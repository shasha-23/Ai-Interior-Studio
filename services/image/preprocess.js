import sharp from 'sharp';
import logger from '../../utils/logger.js';

export const preprocess = {
  resizeImage: async (inputPath, outputPath, targetWidth = 1024, targetHeight = 768) => {
    logger.info(`Preprocessing image: resizing ${inputPath} to ${targetWidth}x${targetHeight}`);
    try {
      await sharp(inputPath)
        .resize(targetWidth, targetHeight, {
          fit: 'cover',
          position: 'center'
        })
        .png() // Ensure standard PNG format
        .toFile(outputPath);
      
      logger.info(`Preprocessed image saved: ${outputPath}`);
      return outputPath;
    } catch (error) {
      logger.error(`Error preprocessing image: ${inputPath}`, error);
      throw error;
    }
  },

  optimizeProductImage: async (inputPath, outputPath, maxWidth = 500, maxHeight = 500) => {
    logger.info(`Optimizing product image aspect: ${inputPath}`);
    try {
      // Crop transparent margins and limit size
      await sharp(inputPath)
        .trim({ threshold: 10 })
        .resize(maxWidth, maxHeight, {
          fit: 'inside',
          withoutEnlargement: true
        })
        .png()
        .toFile(outputPath);

      logger.info(`Optimized product image saved: ${outputPath}`);
      return outputPath;
    } catch (error) {
      logger.error(`Error optimizing product image: ${inputPath}`, error);
      throw error;
    }
  }
};

export default preprocess;
