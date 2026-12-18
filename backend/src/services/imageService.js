import fs from 'fs';
import path from 'path';
import logger from '../utils/logger.js';
import { Readable } from 'stream';
import { finished } from 'stream/promises';

const IMAGES_DIR = path.resolve('temp_images');

/**
 * 🎨 FREE NEURAL IMAGERY (via Pollinations.ai)
 * Uses native fetch (Node 22+)
 */
export const generateNeuralImage = async (prompt, accountId) => {
  try {
    if (!fs.existsSync(IMAGES_DIR)) fs.mkdirSync(IMAGES_DIR, { recursive: true });

    // Clean prompt for URL
    const cleanPrompt = encodeURIComponent(prompt.substring(0, 200));
    const imageUrl = `https://image.pollinations.ai/prompt/${cleanPrompt}?width=1024&height=1024&nologo=true&seed=${Math.random()}`;
    
    const imagePath = path.join(IMAGES_DIR, `img_${accountId}_${Date.now()}.jpg`);
    
    logger.info(`[ImageGen] 🛰️ Fetching neural imagery from Pollinations...`);
    
    const response = await fetch(imageUrl);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    
    const fileStream = fs.createWriteStream(imagePath);
    await finished(Readable.fromWeb(response.body).pipe(fileStream));

    return imagePath;
  } catch (err) {
    logger.error(`[ImageGen] ❌ Failed to generate image: ${err.message}`);
    return null;
  }
};

/**
 * Cleanup old images
 */
export const cleanupImages = () => {
  if (fs.existsSync(IMAGES_DIR)) {
    const files = fs.readdirSync(IMAGES_DIR);
    for (const file of files) {
      fs.unlinkSync(path.join(IMAGES_DIR, file));
    }
  }
};
