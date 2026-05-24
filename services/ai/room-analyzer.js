import sharp from 'sharp';
import logger from '../../utils/logger.js';

export const roomAnalyzer = {
  analyzeRoom: async (imagePath) => {
    logger.info(`Analyzing room image properties: ${imagePath}`);

    try {
      const image = sharp(imagePath);
      const metadata = await image.metadata();

      const width = metadata.width || 800;
      const height = metadata.height || 600;
      const aspect = width / height;

      // Real pixel-level analysis to estimate lighting direction and brightness
      // We will resize the image to a small 8x8 grid to quickly inspect luminosity
      const statsBuffer = await image
        .resize(8, 8, { fit: 'fill' })
        .greyscale()
        .raw()
        .toBuffer();

      let totalBrightness = 0;
      let leftBrightness = 0;
      let rightBrightness = 0;
      let topHalfBrightness = 0;
      let bottomHalfBrightness = 0;

      for (let i = 0; i < statsBuffer.length; i++) {
        const val = statsBuffer[i];
        const row = Math.floor(i / 8);
        const col = i % 8;

        totalBrightness += val;
        
        if (col < 4) leftBrightness += val;
        else rightBrightness += val;

        if (row < 4) topHalfBrightness += val;
        else bottomHalfBrightness += val;
      }

      const avgBrightness = totalBrightness / 64;
      const lightOrientation = leftBrightness > rightBrightness ? 'left-to-right' : 'right-to-left';
      const flooringContrast = bottomHalfBrightness > topHalfBrightness ? 'light-floor' : 'dark-floor';

      // Estimate wall depth and perspective guides
      const isPanoramic = aspect > 1.5;
      const suggestedPerspective = isPanoramic ? 'two-point-wide' : 'one-point-central';

      const analysis = {
        width,
        height,
        aspectRatio: parseFloat(aspect.toFixed(2)),
        averageLuminosity: parseFloat((avgBrightness / 255).toFixed(2)),
        detectedLighting: lightOrientation,
        flooringContrast,
        suggestedPerspective,
        horizontalFocalPoint: width / 2,
        verticalFocalPoint: height * 0.65, // Typically interior cameras look slightly downward
        timestamp: new Date().toISOString()
      };

      logger.info('Room image analysis complete', analysis);
      return analysis;
    } catch (error) {
      logger.error('Failed to analyze room image, using default perspective heuristics', error);
      // Fail-safe default metadata
      return {
        width: 1024,
        height: 768,
        aspectRatio: 1.33,
        averageLuminosity: 0.6,
        detectedLighting: 'left-to-right',
        flooringContrast: 'dark-floor',
        suggestedPerspective: 'one-point-central',
        horizontalFocalPoint: 512,
        verticalFocalPoint: 500,
        timestamp: new Date().toISOString()
      };
    }
  }
};

export default roomAnalyzer;
