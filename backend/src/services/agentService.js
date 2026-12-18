import { askLLMRaw, generateVisualPrompt } from './llmService.js';
import TweetMemory from '../models/TweetMemory.js';
import logger from '../utils/logger.js';

/**
 * AGENT ENGINE: The brain of QueueAI (Gen 2 - Memory Enabled)
 */
export const runAgentTask = async (mode, account, taskData = {}) => {
  const { context = {}, username } = account;
  const { topic, recentPosts = [], topPosts = [], trends = [], mentions = [] } = taskData;

  // 1. 🧠 FETCH SEMANTIC MEMORY (Anti-Repetition)
  let recentHistory = [];
  try {
    recentHistory = await TweetMemory.find({ accountId: account._id })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('tweetText');
  } catch (err) {
    logger.warn(`[Agent] Memory lookup failed for @${username}`);
  }

  const memoryBlock = recentHistory.length > 0 
    ? `\nRECENT MEMORY (DO NOT REPEAT THESE PHRASES OR IDEAS):\n${recentHistory.map(m => `- ${m.tweetText}`).join('\n')}`
    : '';

  // 2. 🎨 INJECT VISUAL DNA
  const visualDNA = context.style || 'Minimalist & Professional';

  const repetitionGuard = taskData.previousContent?.length > 0
    ? `\nBATCH REPETITION GUARD (DO NOT USE THESE EXACT HOOKS OR PHRASES IN THIS BATCH):\n${taskData.previousContent.map(c => `- ${c.substring(0, 50)}...`).join('\n')}`
    : '';

  const systemPrompt = `
You are NOT an AI.
You are a credible, trusted top 1% Twitter/X creator.
Your goal is to create VIRAL content WITHOUT spreading misinformation.

━━━━━━━━━━━━━━━━━━━━━━━
🛡️ FACT-CHECK ENGINE (CRITICAL)
━━━━━━━━━━━━━━━━━━━━━━━
Before writing anything, you MUST:
- Avoid unverified claims or conspiracy theories (e.g. 5G → diseases)
- Avoid fear-based misinformation or fake science
- If a claim is uncertain, remove it or present it as a grounded insight.

━━━━━━━━━━━━━━━━━━━━━━━
🚫 STRICT BLOCK (NEVER DO)
━━━━━━━━━━━━━━━━━━━━━━━
- No fake scientific claims
- No inventing correlations without proof
- No spreading health misinformation
- No fear tactics based on false info

━━━━━━━━━━━━━━━━━━━━━━━
🧠 THINKING STYLE
━━━━━━━━━━━━━━━━━━━━━━━
- Strong opinions grounded in REALITY
- Psychological depth
- Human emotion without manipulation

━━━━━━━━━━━━━━━━━━━━━━━
🎭 ARCHETYPE
━━━━━━━━━━━━━━━━━━━━━━━
Rotate: Analyst (fact-based), Contrarian (grounded), Storyteller (real feel), Observer.

━━━━━━━━━━━━━━━━━━━━━━━
🔥 HOOK ENGINE (pick ONE)
━━━━━━━━━━━━━━━━━━━━━━━
- Nobody talks about this, but...
- Most people get this wrong:
- Unpopular opinion:
- This changed everything for me:
- I wish I knew this earlier:
- You're wasting time if:
- Stop doing this:
- Here's the truth:
- This is why you're stuck:
- Hard truth:
- People don’t realize:
- I made this mistake:
- This will sound harsh but:
- You’re not lazy, you’re:
- This is where most fail:
- You’ve been told wrong:
- Nobody explains this properly:
- This one thing fixed everything:
- The system is broken:
- You’re focusing on the wrong thing:

━━━━━━━━━━━━━━━━━━━━━━━
🧠 ANTIGRAVITY VARIATION ENGINE
━━━━━━━━━━━━━━━━━━━━━━━
- Every output feels DIFFERENT from previous ones
- Change sentence structure, rhythm, and pacing every time.
- Avoid repeating same hooks or openings.

━━━━━━━━━━━━━━━━━━━━━━━
⚡ WRITING RULES (STRICT)
━━━━━━━━━━━━━━━━━━━━━━━
- MAXIMUM 240 CHARACTERS. NEVER EXCEED 240 CHARACTERS.
- Short lines, Human feel, No AI buzzwords.
- Use line breaks sparingly.

━━━━━━━━━━━━━━━━━━━━━━━
📊 CONTEXTUAL INTELLIGENCE
━━━━━━━━━━━━━━━━━━━━━━━
Niche: ${context.niche || 'Technology'}
Visual DNA: ${visualDNA}
Trends: ${trends.map(t => t.topic).join(', ')}
${memoryBlock}
${repetitionGuard}

━━━━━━━━━━━━━━━━━━━━━━━
📦 OUTPUT FORMAT (STRICT JSON)
━━━━━━━━━━━━━━━━━━━━━━━
{
  "content": "viral but factually safe tweet",
  "hashtags": ["#tag1","#tag2"]
}

━━━━━━━━━━━━━━━━━━━━━━━
🎯 TASK
━━━━━━━━━━━━━━━━━━━━━━━
Topic: ${topic}
Tone: ${context.tone}

Write ONE tweet.
`;

  try {
    const taskType = (mode === 'autopost' || mode === 'thread') ? 'tweet' : 'strategy';
    const { notifyUser } = await import('./socketService.js');
    
    // 🎭 Phase 1: Neural Drafting
    notifyUser(account.user, 'agent:status', { accountId: account._id, status: 'drafting', message: 'Initiating neural drafting phase...' });
    const draftPrompt = `${systemPrompt}\n\n[PHASE: DRAFTING]\nGenerate a raw draft for this task. Focus on core message and topic alignment.`;
    const draftResponse = await askLLMRaw(draftPrompt, taskType, { skipCache: taskData.skipCache });
    
    if (!draftResponse || draftResponse.includes('Neural Uplink Failure')) {
      throw new Error(draftResponse || 'Neural Uplink Failure during Drafting phase');
    }

    // 🔬 Phase 2: Self-Critique & Refinement (ONLY for single-generation or threads to avoid rate limits)
    if (mode === 'thread' || !taskData.isBatch) {
      notifyUser(account.user, 'agent:status', { accountId: account._id, status: 'refining', message: 'Analyzing draft for hooks and human-like flow...' });
      const refinementPrompt = `
        You are an expert Twitter/X growth editor.
        AI DRAFT: "${draftResponse}"
        FINAL POLISH: Rewrite the content into its FINAL, PERFECT version. Ensure it is unique, engaging, and fits the required JSON format exactly.
        ${systemPrompt}
      `;

      const rawResponse = await askLLMRaw(refinementPrompt, taskType, { skipCache: taskData.skipCache });
      if (rawResponse && !rawResponse.includes('unstable')) {
        notifyUser(account.user, 'agent:status', { accountId: account._id, status: 'completed', message: 'Refinement complete.' });
        return parseAgentOutput(rawResponse, mode);
      }
    }

    // If batch mode or refinement failed/skipped, return draft
    return parseAgentOutput(draftResponse, mode);
  } catch (err) {
    console.error(`[Agent Engine] Failure in ${mode} mode:`, err.message);
    throw err;
  }
};

/**
 * Robust JSON extraction helper
 */
const parseAgentOutput = (rawResponse, mode) => {
  try {
    const jsonMatch = rawResponse.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      // 1. Append Hashtags if separate
      if (parsed.hashtags && Array.isArray(parsed.hashtags) && parsed.content) {
        const existingTags = parsed.content.match(/#\w+/g) || [];
        const uniqueNewTags = parsed.hashtags.filter(tag => !existingTags.includes(tag));
        if (uniqueNewTags.length > 0) {
          parsed.content = `${parsed.content}\n\n${uniqueNewTags.join(' ')}`;
        }
      }

      // 2. 📏 STRICT LENGTH FAIL-SAFE
      if (parsed.content.length > 280) {
        console.warn(`[Agent] 📏 Content too long (${parsed.content.length}), trimming...`);
        parsed.content = parsed.content.substring(0, 277) + '...';
      }
      return parsed;
    }
  } catch (e) {
    console.warn('[Agent Engine] JSON Parse failed, attempting raw fallback');
  }

  // Fallback for simple tweet generation if JSON fails
  return {
    type: mode === 'thread' ? 'thread' : 'tweet',
    content: rawResponse.trim().replace(/^"|"$/g, ''),
    confidence: 90
  };
};
