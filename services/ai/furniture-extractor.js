import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { loadImage, createCanvas } from 'canvas';
import logger from '../../utils/logger.js';
import config from '../../server-configs.js';

export const furnitureExtractor = {
  extractFurniture: async (productImagePath, outputTempPath) => {
    logger.info(`Extracting furniture from product image: ${productImagePath}`);

    try {
      // Resolve path (could be public asset or absolute storage path)
      let resolvedSrc = productImagePath;
      if (productImagePath.startsWith('/')) {
        resolvedSrc = path.join(config.paths.public, productImagePath);
      }

      if (!fs.existsSync(resolvedSrc)) {
        throw new Error(`Catalog image does not exist: ${resolvedSrc}`);
      }

      // Step 1: Load image onto canvas for pixel-level background removal (chroma keying)
      const imgElement = await loadImage(resolvedSrc);
      const canvas = createCanvas(imgElement.width, imgElement.height);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(imgElement, 0, 0);

      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const pixels = imgData.data;

      // Scan and remove solid white, light-grey, or off-white backgrounds
      // Threshold: if R, G, B are all > 240, turn alpha to 0 (transparent)
      let removedCount = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const r = pixels[i];
        const g = pixels[i + 1];
        const b = pixels[i + 2];
        const a = pixels[i + 3];

        if (a > 0) {
          // If close to white or off-white
          if (r > 240 && g > 240 && b > 240) {
            pixels[i + 3] = 0; // Set alpha to 0 (transparent)
            removedCount++;
          }
        }
      }

      if (removedCount > 0) {
        logger.info(`Extracted transparency: Keyed out ${removedCount} white/light-grey background pixels.`);
      }

      ctx.putImageData(imgData, 0, 0);

      // Save key-out canvas to temporary buffer
      const tempBufferedKeyOut = canvas.toBuffer('image/png');

      // Step 2: Use sharp to automatically trim excess transparent boundaries around the furniture
      await sharp(tempBufferedKeyOut)
        .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 10 })
        .toFile(outputTempPath);

      logger.info(`Furniture background removal and tight crop complete. Output: ${outputTempPath}`);
      return outputTempPath;
    } catch (error) {
      logger.error('Failed during furniture extraction, copying source as fallback', error);
      
      // Fallback: copy original product image to output path
      try {
        let resolvedSrc = productImagePath;
        if (productImagePath.startsWith('/')) {
          resolvedSrc = path.join(config.paths.public, productImagePath);
        }
        fs.copyFileSync(resolvedSrc, outputTempPath);
        return outputTempPath;
      } catch (err) {
        logger.error('Fatal extraction fallback failure', err);
        throw error;
      }
    }
  }
};

export default furnitureExtractor;
