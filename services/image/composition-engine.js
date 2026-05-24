import fs from 'fs';
import { loadImage, createCanvas } from 'canvas';
import shadowEngine from './shadow-engine.js';
import perspectiveEngine from './perspective-engine.js';
import logger from '../../utils/logger.js';

export const compositionEngine = {
  compositeLayers: async (backgroundPath, productPath, placement, roomAnalysis, outputPath) => {
    logger.info(`Stitching layers: Background=${backgroundPath}, Product=${productPath}, Output=${outputPath}`);

    try {
      // 1. Load both layers
      const bgImg = await loadImage(backgroundPath);
      const prodImg = await loadImage(productPath);

      // 2. Create target rendering canvas matching background dimensions
      const canvas = createCanvas(bgImg.width, bgImg.height);
      const ctx = canvas.getContext('2d');

      // 3. Layer 1: Background room render
      ctx.drawImage(bgImg, 0, 0, bgImg.width, bgImg.height);

      // 4. Layer 2: Shadows (grounding the furniture)
      shadowEngine.renderShadow(ctx, placement, roomAnalysis);

      // 5. Layer 3: Perspective transformed product
      perspectiveEngine.applyPerspective(ctx, prodImg, placement, roomAnalysis);

      // 6. Output composition to file
      const buffer = canvas.toBuffer('image/png');
      fs.writeFileSync(outputPath, buffer);

      logger.info(`Layer compositing completed successfully. Final image saved to: ${outputPath}`);
      return outputPath;
    } catch (error) {
      logger.error('Failed layer composition rendering', error);
      throw error;
    }
  }
};

export default compositionEngine;
