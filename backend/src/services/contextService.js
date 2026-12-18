import { askLLMRaw } from './llmService.js';

export const generateContext = async (profileData, userInput) => {
  const prompt = `Analyze this Twitter profile and generate a content strategy.

Bio: ${profileData.bio || 'None provided'}
Username: ${profileData.username}
Requested Niche: ${userInput.niche}
Requested Tone: ${userInput.tone}

Return ONLY a valid JSON object with the following exact structure, no markdown formatting or extra conversational text:
{
  "niche": "string",
  "tone": "string",
  "interests": ["string", "string"],
  "style": "string",
  "keywords": ["string", "string"]
}`;

  console.log(`[Context Engine] Generating multi-account context for @${profileData.username}`);
  
  const rawText = await askLLMRaw(prompt);
  
  if (rawText) {
    try {
      // Attempt to clean JSON if LLM added markdown block ticks
      const cleanJson = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
      const context = JSON.parse(cleanJson);
      
      // Validate core fields
      return {
        niche: context.niche || userInput.niche,
        tone: context.tone || userInput.tone,
        interests: Array.isArray(context.interests) ? context.interests : [userInput.niche],
        style: context.style || userInput.tone,
        keywords: Array.isArray(context.keywords) ? context.keywords : []
      };
    } catch (e) {
      console.error(`[Context Engine] Failed to parse LLM JSON:`, e.message);
    }
  }

  console.log(`[Context Engine] Falling back to default context for @${profileData.username}`);
  // Safe Fallback if LLM fails or parsing fails
  return {
    niche: userInput.niche,
    tone: userInput.tone,
    interests: [userInput.niche],
    style: userInput.tone,
    keywords: []
  };
};
