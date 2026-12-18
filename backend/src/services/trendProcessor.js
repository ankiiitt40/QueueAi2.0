import { askLLMRaw } from './llmService.js';
import { logSystem } from '../utils/logger.js';

export const processTrend = async (trendTopic) => {
  const prompt = `Analyze this trend:
Topic: ${trendTopic}

Return ONLY a valid JSON object matching exactly this structure, no markdown formatting or extra conversational text:
{
  "category": "string",
  "relevanceScore": number,
  "keywords": ["string", "string"]
}
Note: category should be a single word like AI, Sports, Politics, Tech, etc. relevanceScore should be a number from 0 to 100.`;

  const rawText = await askLLMRaw(prompt);
  
  if (rawText) {
    try {
      const cleanJson = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleanJson);
      return {
        category: parsed.category || 'General',
        relevanceScore: typeof parsed.relevanceScore === 'number' ? parsed.relevanceScore : 50,
        keywords: Array.isArray(parsed.keywords) ? parsed.keywords : []
      };
    } catch (e) {
      logSystem(`Failed to parse LLM JSON for trend ${trendTopic}: ${e.message}`);
    }
  }

  // Fallback if LLM fails
  return { category: 'General', relevanceScore: 50, keywords: [] };
};
