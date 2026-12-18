import TweetMemory from '../models/TweetMemory.js';



import { askLLMRaw } from './llmService.js';

import mongoose from 'mongoose';
import { getRelevantTrends } from './trendService.js';

export const getNeuralTrends = async (account) => {
  const niche = account.context?.niche || 'Technology';
  const tone = account.context?.tone || 'Professional';
  const rawTrends = await getRelevantTrends(niche, 5);
  
  // Enrich with AI Context
  const enriched = await Promise.all(rawTrends.map(async (t) => {
    const prompt = `
      Provide exactly ONE strategic 'tactical hook' for a tweet that leverages this trend.
      
      RULES:
      - Return ONLY the hook text.
      - NO intro (e.g. "Here is a hook...").
      - NO prefix (e.g. "AI Strategy:").
      - NO meta-talk.
      - Stay perfectly in character for this specific agent: Niche ${niche}, Tone ${tone}.
    `;
    const hook = await askLLMRaw(prompt, 'general');
    return {
      ...t,
      aiHook: hook?.replace(/^(AI Strategy:|Here's a strategic hook:|Tactical Hook:)\s*/i, '').replace(/^"|"$/g, '').trim() || 'High potential for engagement in current cycle.'
    };
  }));

  return enriched;
};

export const getComprehensiveAnalytics = async (accountId) => {
  const stats = await TweetMemory.aggregate([
    { $match: { accountId: new mongoose.Types.ObjectId(accountId) } },
    {
      $facet: {
        // 1. Engagement Data for Charts
        engagementData: [
          {
            $project: {
              date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
              engagements: { $add: ["$performance.likes", { $multiply: ["$performance.retweets", 2] }] }
            }
          },
          { $group: { _id: "$date", engagements: { $sum: "$engagements" } } },
          { $sort: { "_id": 1 } },
          { $project: { date: "$_id", engagements: 1, _id: 0 } }
        ],
        // 2. Top Tweets
        topTweets: [
          {
            $addFields: {
              engagementScore: { $add: ['$performance.likes', { $multiply: ['$performance.retweets', 2] }] }
            }
          },
          { $sort: { engagementScore: -1 } },
          { $limit: 5 },
          { $project: { text: "$tweetText", performance: 1, engagementScore: 1, createdAt: 1 } }
        ],
        // 3. Best Posting Time
        bestTime: [
          { $group: { _id: { $hour: '$createdAt' }, avgEng: { $avg: { $add: ['$performance.likes', { $multiply: ['$performance.retweets', 2] }] } } } },
          { $sort: { avgEng: -1 } },
          { $limit: 1 }
        ],
        // 4. Best Tone
        bestTone: [
          { $group: { _id: '$context.tone', avgEng: { $avg: { $add: ['$performance.likes', { $multiply: ['$performance.retweets', 2] }] } } } },
          { $sort: { avgEng: -1 } },
          { $limit: 1 }
        ],
        // 5. General Stats
        overallStats: [
          {
            $group: {
              _id: null,
              totalTweets: { $sum: 1 },
              avgLikes: { $avg: '$performance.likes' },
              avgRetweets: { $avg: '$performance.retweets' }
            }
          }
        ]
      }
    }
  ]);

  const result = stats[0];
  
  // Format Best Time
  const hour = result.bestTime[0]?._id;
  let formattedTime = 'Not enough data';
  if (hour !== undefined && result.overallStats[0]?.totalTweets >= 30 && result.bestTime[0].avgEng > 0) {
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    formattedTime = `${displayHour} ${period} UTC`;
  }

  return {
    engagementData: result.engagementData,
    topTweets: result.topTweets,
    bestTime: formattedTime,
    bestTone: result.bestTone[0]?._id || 'General',
    stats: result.overallStats[0] || { totalTweets: 0, avgLikes: 0, avgRetweets: 0 }
  };
};

/**
 * General engagement stats
 */
export const getEngagementStats = async (accountId) => {
  const stats = await TweetMemory.aggregate([
    { $match: { accountId: new mongoose.Types.ObjectId(accountId) } },
    {
      $group: {
        _id: null,
        totalTweets: { $sum: 1 },
        avgLikes: { $avg: '$performance.likes' },
        avgRetweets: { $avg: '$performance.retweets' }
      }
    }
  ]);

  return stats.length > 0 ? stats[0] : { totalTweets: 0, avgLikes: 0, avgRetweets: 0 };
};

/**
 * Generate AI Insights using LLM
 */
export const generateAIInsights = async (data) => {
  const prompt = `Analyze this Twitter performance data and provide 3-5 actionable insights to improve growth.
  
Data Summary:
- Best Time: ${data.bestTime}
- Best Tone: ${data.bestTone}
- Total Tweets: ${data.stats.totalTweets}
- Avg Engagement: Likes: ${data.stats.avgLikes.toFixed(1)}, Retweets: ${data.stats.avgRetweets.toFixed(1)}

Top Tweets for reference:
${data.topTweets.map((t, i) => `${i + 1}. ${t.text?.substring(0, 50)}...`).join('\n')}

Rules:
1. Return exactly 3-5 bullet points.
2. Be specific and data-driven.
3. Keep it brief.`;

  const response = await askLLMRaw(prompt);
  if (!response) return ["Keep posting consistently", "Engage with your audience", "Monitor your analytics"];

  return response.split('\n').filter(line => line.trim().length > 10).map(line => line.replace(/^[0-9*.-]\s*/, '').trim());
};


