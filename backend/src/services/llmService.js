import { redisConnection } from '../config/redis.js';
import logger from '../utils/logger.js';
import crypto from 'crypto';

/**
 * HYBRID LLM SERVICE (PRODUCTION HARDENED)
 * Features: Global Throttling, User Rate Limiting, Resilience, Caching
 */

const CONFIG = {
  groq: {
    key: process.env.GROQ_API_KEY,
    url: 'https://api.groq.com/openai/v1/chat/completions',
    model: 'llama-3.1-8b-instant'
  },
  gemini: {
    key: process.env.GEMINI_API_KEY,
    url: (model) => `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash'
  },
  cacheTTL: 600, // 10 Minutes
  globalThrottling: {
    limit: 100, // Increased for bulk generation resilience
    window: 60
  }
};

const hashPrompt = (prompt) => crypto.createHash('md5').update(prompt).digest('hex');

/**
 * THROTLLER: Protects LLM quotas from abuse
 */
const checkRateLimits = async (userId, isManual = false) => {
  const now = Math.floor(Date.now() / 1000);
  const minuteKey = `llm:global:limit:${now}`;
  
  // 1. Global Throttle
  const currentGlobal = await redisConnection.incr(minuteKey);
  if (currentGlobal === 1) await redisConnection.expire(minuteKey, 60);
  if (currentGlobal > CONFIG.globalThrottling.limit) return { allowed: false, reason: 'Global capacity reached' };

  // 2. Per-User Throttle for Manual Generation
  if (isManual && userId) {
    const userKey = `llm:user:limit:${userId}:${now}`;
    const currentUser = await redisConnection.incr(userKey);
    if (currentUser === 1) await redisConnection.expire(userKey, 60);
    if (currentUser > 5) return { allowed: false, reason: 'User rate limit exceeded (5/min)' };
  }

  return { allowed: true };
};

const callGroq = async (prompt, modelName = CONFIG.groq.model) => {
  const res = await fetch(CONFIG.groq.url, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${CONFIG.groq.key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: modelName,
      messages: [{ role: 'user', content: prompt.substring(0, 5000) }], // Strict limit
      temperature: 0.8,
      max_tokens: 1024
    })
  });
  if (!res.ok) throw new Error(`Groq Error: ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim();
};

const callGemini = async (prompt, retryCount = 0, modelName = CONFIG.gemini.model) => {
  try {
    const url = CONFIG.gemini.url(modelName);
    const res = await fetch(url, {
      method: 'POST', signal: AbortSignal.timeout(30000),
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': CONFIG.gemini.key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt.substring(0, 5000) }] }],
        generationConfig: { temperature: 0.8, maxOutputTokens: 2048 }
      })
    });
    
    if (res.status === 429 && retryCount < 3) {
      const errorBody = await res.json().catch(() => ({}));
      const message = errorBody.error?.message || '';
      
      // If limit is truly 0, don't waste time retrying
      if (message.includes('limit: 0')) {
        throw new Error(`Gemini Quota Exceeded (Limit 0): ${message}`);
      }

      const waitTime = Math.pow(2, retryCount) * 1000 + 5000;
      logger.warn(`[LLM] Gemini Rate Limit (429). Retrying in ${waitTime}ms...`);
      await new Promise(r => setTimeout(r, waitTime));
      return callGemini(prompt, retryCount + 1, modelName);
    }

    if (!res.ok) {
      const errorBody = await res.json().catch(() => ({}));
      throw new Error(`Gemini Error ${res.status}: ${errorBody.error?.message || 'Unknown failure'}`);
    }

    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  } catch (err) {
    if (retryCount < 3 && !err.message.includes('404')) {
      await new Promise(r => setTimeout(r, 2000));
      return callGemini(prompt, retryCount + 1, modelName);
    }
    throw err;
  }
};

export const generateAIResponse = async ({ task = 'general', prompt, skipCache = false, userId = null }) => {
  if (!prompt) throw new Error('Empty prompt');
  
  // 1. Security & Rate Limiting
  const rl = await checkRateLimits(userId, skipCache);
  if (!rl.allowed) throw Error('AI rate limit reached');

  const cacheKey = `llm:cache:${hashPrompt(prompt)}`;
  
  // 2. Cache Logic
  if (!skipCache) {
    const cached = await redisConnection.get(cacheKey);
    if (cached) return cached;
  }

  // 3. Resilient Provider Execution
  try {
    let result;
    const errors = [];

    // 1. PRIMARY: GEMINI (Latest Generation First)
    const geminiModels = [CONFIG.gemini.model];
    for (const model of geminiModels) {
      try {
        result = await callGemini(prompt, 0, model);
        if (result) break;
      } catch (e) { errors.push(`Gemini(${model}): ${e.message}`); }
    }

    if (!result) throw new Error('Gemini unavailable');

    if (!result) throw new Error('Empty AI response');

    // 🛡️ AGGRESSIVE CLEANING: Strip JSON, Thinking, and Markdown
    let cleanResult = result
      .replace(/```json[\s\S]*?```/gi, (match) => {
        try {
          const content = match.replace(/```json|```/gi, '').trim();
          const parsed = JSON.parse(content);
          return parsed.content || parsed.text || parsed.tweet || content;
        } catch (e) { return match.replace(/```json|```/gi, '').trim(); }
      })
      .replace(/```[\s\S]*?```/gi, '') // Remove other code blocks
      .replace(/\{"type":.*?\}/gi, '') // Remove raw JSON leakage
      .replace(/\[PHASE:.*?\]/gi, '') // Remove phase tags
      .replace(/\[END DRAFT\]/gi, '')
      .replace(/\*\*Draft:\*\*/gi, '') // Remove draft artifacts
      .replace(/\*\*Draft Analysis:\*\*/gi, '')
      .replace(/Draft Analysis:[\s\S]*/gi, '') // Remove analysis blocks
      .replace(/^(I'll generate|Here is a|Sure, here's|Certainly!|Breakthrough Alert:).*:?/i, '') 
      .trim();

    // 4. Update Cache
    await redisConnection.set(cacheKey, cleanResult, 'EX', CONFIG.cacheTTL);
    return cleanResult;

  } catch (err) {
    throw new Error('AI provider unavailable');
  }
};

export const askLLMRaw = async (prompt, task = 'general', options = {}) => {
  return generateAIResponse({ task, prompt, ...options });
};

/**
 * 🎨 VISUAL PROMPT GENERATOR
 * Transforms a tweet/topic into a cinematic image prompt
 */
export const generateVisualPrompt = async (tweetContent, niche = 'General') => {
  const prompt = `
    You are a professional AI prompt engineer for Midjourney and DALL-E.
    TWEET CONTENT: "${tweetContent}"
    NICHE: ${niche}
    
    TASK: Create a ONE-SENTENCE cinematic, high-fidelity image prompt that visually represents the core message of this tweet.
    STYLE: Professional, 8k, realistic, cinematic lighting, photorealistic.
    RULE: Do NOT use text or labels in the image. No preamble. Just the prompt.
  `;
  
  const visualPrompt = await askLLMRaw(prompt, 'strategy', { skipCache: true });
  return visualPrompt.replace(/^Prompt:|^"|"$|Image Prompt:/gi, '').trim();
};

