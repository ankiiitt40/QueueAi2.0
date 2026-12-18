import { TwitterApi } from 'twitter-api-v2';

/**
 * Upload image buffer to Twitter v1.1 Media API
 * @param {string} accessToken 
 * @param {Buffer} imageBuffer 
 * @returns {Promise<string|null>} - media_id
 */
export const uploadTweetMedia = async (accessToken, imageBuffer) => {
  try {
    // Twitter v1.1 is required for media uploads even when using v2 for tweets
    const client = new TwitterApi(accessToken);
    
    console.log('[Media Service] Uploading media to Twitter...');
    
    const mediaId = await client.v1.uploadMedia(imageBuffer, {
      mimeType: 'image/png'
    });

    console.log(`[Media Service] Upload successful. Media ID: ${mediaId}`);
    return mediaId;
  } catch (error) {
    console.error('[Media Service] Upload failed:', error.message);
    return null;
  }
};
