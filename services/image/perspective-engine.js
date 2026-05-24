import logger from '../../utils/logger.js';

export const perspectiveEngine = {
  applyPerspective: (ctx, img, placement, roomAnalysis) => {
    logger.info('Applying perspective alignment transformations to furniture layer');

    const { x, y, width, height } = placement;
    const { suggestedPerspective = 'one-point-central', detectedLighting = 'left-to-right' } = roomAnalysis;

    ctx.save();

    // 1. Move to drawing center
    ctx.translate(x + width / 2, y + height / 2);

    // 2. Add slight rotation or shear based on perspective analysis
    if (suggestedPerspective === 'two-point-wide') {
      // Slanted perspective - add subtle skewing
      const skewX = detectedLighting === 'left-to-right' ? 0.04 : -0.04;
      ctx.transform(1, 0, skewX, 1, 0, 0);
    } else {
      // Central perspective - perfectly parallel, maybe slight 1.5-degree angle for realism
      ctx.rotate(0.01);
    }

    // 3. Draw the isolated product image centered at translation coordinates
    ctx.drawImage(img, -width / 2, -height / 2, width, height);

    ctx.restore();
    logger.info('Perspective projection drawn successfully');
  }
};

export default perspectiveEngine;
