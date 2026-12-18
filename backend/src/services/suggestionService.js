import { askLLMRaw } from './llmService.js';

/**
 * Generates viral suggestions with robust JSON extraction and fallback
 */
export const generateSuggestions = async (userInput, context, trends) => {
  const trendString = trends?.map(t => t.topic).join(', ') || 'General News';
  
  const prompt = `### AI VIRAL STRATEGIST MODE
  User Topic: ${userInput}
  Niche: ${context?.niche || 'Technology'}
  Tone: ${context?.tone || 'Professional'}
  Trends: ${trendString}

  Generate unique, viral hooks and strategic tweet ideas. 
  Avoid generic templates. Be specific to the topic.
  
  Return ONLY a valid JSON object:
  {
    "hooks": ["specific hook 1", "specific hook 2"],
    "tweetIdeas": ["specific idea 1", "specific idea 2"],
    "hashtags": ["#tag1", "#tag2"]
  }
  
  NO markdown, NO conversational text.`;

  try {
    const response = await askLLMRaw(prompt, 'suggest');
    if (!response) throw new Error('AI returned empty response');

    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Invalid JSON format');
    
    const parsed = JSON.parse(jsonMatch[0]);
    
    return {
      hooks: Array.isArray(parsed.hooks) ? parsed.hooks : [],
      tweetIdeas: Array.isArray(parsed.tweetIdeas) ? parsed.tweetIdeas : [],
      hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags : []
    };

  } catch (err) {
    console.error('[Suggestion Engine] Error:', err.message);
    
    // 🛡️ DYNAMIC FALLBACK: If LLM fails, generate better pseudo-random content
    const variations = [
      { h: `The future of ${userInput} is here. 🚀`, i: `Deep dive into how ${userInput} changes the game.` },
      { h: `Unpopular opinion: ${userInput} is underrated. 🧵`, i: `Comparing ${userInput} with current industry standards.` },
      { h: `Stop scrolling! ${userInput} just hit a new milestone. 📈`, i: `Why every professional in ${context?.niche || 'this niche'} needs to watch ${userInput}.` }
    ];
    const pick = variations[Math.floor(Math.random() * variations.length)];

    return {
      hooks: [pick.h, `Everything you need to know about ${userInput} right now.`],
      tweetIdeas: [pick.i, `Step-by-step guide to mastering ${userInput}.`],
      hashtags: ["#QueueAI", "#Innovation", `#${userInput.replace(/\s+/g, '')}`]
    };
  }
};
