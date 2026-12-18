import Trend from '../models/Trend.js';
import { processTrend } from './trendProcessor.js';
import { redisConnection } from '../config/redis.js';
import { logSystem } from '../utils/logger.js';

/**
 * Hourly trend refresh with SCAN-based cache invalidation
 */
export const fetchAndProcessTrends = async () => {
  logSystem('🔄 Refreshing Trend Pool...');
  
  const fallbacks = {
    "Technology": ["AI Regulation 2024", "Rust Language Growth", "Edge Computing", "Web3 Revitalization", "Quantum Breakthroughs"],
    "Business": ["Post-Inflation Markets", "Remote Work Evolution", "Venture Capital Shifts", "Circular Economy", "SaaS Consolidation"],
    "Sports": ["Cricket World Cup Stats", "IPL Neural Analysis", "Olympic Preparation", "F1 Technical Changes", "Football Transfers"],
    "Entertainment": ["Box Office Recovery", "Streaming Fatigue", "Metaverse Gaming", "Digital Identity", "Indie Film Renaissance"],
    "General": ["Global Economy", "Climate Resilience", "Mental Health Awareness", "Digital Wellness", "Urban Evolution"]
  };
  
  for (const category of Object.keys(fallbacks)) {
    const topics = fallbacks[category];
    for (const topic of topics) {
      const processed = await processTrend(topic);
      
      await Trend.findOneAndUpdate(
        { topic },
        {
          topic,
          volume: Math.floor(Math.random() * 50000) + 10000,
          category,
          keywords: processed?.keywords || [category.toLowerCase()],
          expiresAt: new Date(Date.now() + 86400000)
        },
        { upsert: true }
      );
    }
  }

  // Cleanup old records
  await Trend.deleteMany({ expiresAt: { $lt: new Date() } });

  // 🛡️ SCALABLE CACHE INVALIDATION: Use SCAN instead of KEYS
  // KEYS blocks the Redis event loop, SCAN is non-blocking
  let cursor = '0';
  do {
    const reply = await redisConnection.scan(cursor, 'MATCH', 'trends:*', 'COUNT', 100);
    cursor = reply[0];
    const keys = reply[1];
    if (keys.length > 0) {
      await redisConnection.del(...keys);
    }
  } while (cursor !== '0');

  logSystem('✨ Trends refreshed and cache cleared via SCAN.');
};

/**
 * Niche-matching with safe RegExp handling
 */
/**
 * Niche-matching with AI fallback for ultra-relevance
 */
export const getRelevantTrends = async (niche = 'General', limit = 1) => {
  // 1. Database Lookup (Strict Match)
  let trends = await Trend.find({
    $text: { $search: niche },
    category: { $ne: 'Synthesized' } // Don't reuse old synthesized topics
  }, {
    score: { $meta: "textScore" }
  })
  .sort({ score: { $meta: "textScore" }, volume: -1 })
  .limit(limit)
  .lean();

  // 🛡️ Filter by score: If match is too weak, force synthesis
  if (trends.length > 0 && (trends[0].score < 1.5 || !niche.toLowerCase().includes(trends[0].topic.toLowerCase().split(' ').pop()))) {
    trends = [];
  }

  // 2. AI Synthesis Fallback (If no DB match)
  if (trends.length < limit) {
    const missingCount = limit - trends.length;
    logSystem(`[Trends] Insufficient DB matches for "${niche}" (${trends.length}/${limit}). Synthesizing ${missingCount} neural topics...`);
    const { askLLMRaw } = await import('./llmService.js');
    
    const synthesizedResponse = await askLLMRaw(
      `CRITICAL: You are an expert trend researcher.
       CURRENT MISSION NICHE: "${niche}"
       TASK: Generate ${missingCount} unique controversial "Hot Takes" or "Hidden Truths" for the mission above.
       RULE 1: Use ONLY the mission niche "${niche}". Avoid generic business talk.
       RULE 2: Each topic should challenge a common myth or reveal a "100x" insight.
       RULE 3: Every topic MUST be different from others.
       RULE 4: Output ONLY a JSON array of strings. No hashtags.
       Example: ["Topic 1", "Topic 2"]`, 
      'strategy',
      { skipCache: true }
    );

    try {
      const jsonMatch = synthesizedResponse.match(/\[.*\]/s);
      if (jsonMatch) {
        const topics = JSON.parse(jsonMatch[0]);
        topics.forEach(t => {
          trends.push({
            topic: t,
            volume: 10000,
            category: 'Synthesized'
          });
        });
      } else {
        // Fallback for raw string if JSON fails
        trends.push({
          topic: synthesizedResponse || `Latest insights in ${niche}`,
          volume: 10000,
          category: 'Synthesized'
        });
      }
    } catch (e) {
      logSystem('[Trends] Synthesis Parse failed, using raw fallback');
      trends.push({
        topic: synthesizedResponse || `Latest insights in ${niche}`,
        volume: 10000,
        category: 'Synthesized'
      });
    }
  }
  
  return trends.slice(0, limit);
};
