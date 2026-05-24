import logger from '../../utils/logger.js';

export const shadowEngine = {
  renderShadow: (ctx, placement, roomAnalysis) => {
    const { x, y, width, height, shadowOpacity = 0.5 } = placement;
    const { detectedLighting = 'left-to-right' } = roomAnalysis;

    logger.info(`Rendering realistic shadows. Lighting orientation: ${detectedLighting}`);

    ctx.save();

    // 1. Draw Broad Cast Shadow (soft blurred drop shadow)
    // Offset the shadow horizontal offset based on the light direction
    const xOffset = detectedLighting === 'left-to-right' ? width * 0.12 : -width * 0.12;
    const shadowY = y + height - 5; // Near base of furniture
    const shadowHeight = Math.max(12, height * 0.08); // Height of base shadow ellipse

    ctx.shadowColor = 'rgba(10, 10, 12, 0.28)';
    ctx.shadowBlur = Math.round(width * 0.06); // Extremely soft edge blur
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    // Draw broad shadow ellipse cast on the floor
    ctx.fillStyle = 'rgba(12, 12, 15, 0.35)';
    ctx.beginPath();
    ctx.ellipse(
      x + width / 2 + xOffset, 
      shadowY + 5, 
      width * 0.52, 
      shadowHeight, 
      0, 0, 2 * Math.PI
    );
    ctx.fill();

    // 2. Draw Tight Contact Occlusion Shadow (darker, no blur, directly underneath contact points)
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.fillStyle = `rgba(5, 5, 8, ${shadowOpacity})`;

    ctx.beginPath();
    ctx.ellipse(
      x + width / 2, 
      shadowY, 
      width * 0.46, 
      shadowHeight * 0.45, 
      0, 0, 2 * Math.PI
    );
    ctx.fill();

    ctx.restore();
    logger.info('Shadow maps successfully layered');
  }
};

export default shadowEngine;
