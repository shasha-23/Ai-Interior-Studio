import { loadImage, createCanvas } from 'canvas';
import fs from 'fs';
import logger from '../../utils/logger.js';

export const maskGenerator = {
  createSilhouetteMask: async (extractedProductPath, outputMaskPath) => {
    logger.info(`Generating silhouette alpha mask for product: ${extractedProductPath}`);

    try {
      const img = await loadImage(extractedProductPath);
      const canvas = createCanvas(img.width, img.height);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);

      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const pixels = imgData.data;

      // Convert any pixel with alpha > 0 to solid black, and transparent pixels to white (silhouette mask)
      for (let i = 0; i < pixels.length; i += 4) {
        const a = pixels[i + 3];
        if (a > 20) {
          pixels[i] = 0;     // R
          pixels[i + 1] = 0; // G
          pixels[i + 2] = 0; // B
          pixels[i + 3] = 255; // Solid Alpha
        } else {
          pixels[i] = 255;
          pixels[i + 1] = 255;
          pixels[i + 2] = 255;
          pixels[i + 3] = 255;
        }
      }

      ctx.putImageData(imgData, 0, 0);
      const buffer = canvas.toBuffer('image/png');
      fs.writeFileSync(outputMaskPath, buffer);
      
      logger.info(`Silhouette mask saved: ${outputMaskPath}`);
      return outputMaskPath;
    } catch (error) {
      logger.error('Failed to create silhouette mask', error);
      throw error;
    }
  }
};

export default maskGenerator;
