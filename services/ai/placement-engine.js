import logger from '../../utils/logger.js';

export const placementEngine = {
  calculatePlacement: (productCategory, roomAnalysis) => {
    const { width = 1024, height = 768, verticalFocalPoint = 500 } = roomAnalysis;
    
    logger.info(`Calculating smart placement coordinates for category: ${productCategory}`);

    let placement = {
      x: 0,
      y: 0,
      scale: 1.0,
      width: 0,
      height: 0,
      anchorPoint: 'bottom-center',
      depthIndex: 5, // Z-index ordering
      shadowAngle: 45, // shadow spread angle
      shadowOpacity: 0.45
    };

    // Calculate dimensions based on category to keep perspective size realistic
    switch (productCategory.toLowerCase()) {
      case 'sofa':
      case 'bed':
        // Sofas and beds sit on the floor, in the lower center of the room.
        placement.scale = 0.55;
        placement.width = Math.round(width * placement.scale);
        placement.height = Math.round(placement.width * 0.55); // Sofa/bed aspect ratio typical
        placement.x = Math.round((width - placement.width) / 2);
        placement.y = Math.round(height * 0.58); // Set on flooring floor plane
        placement.anchorPoint = 'bottom-center';
        placement.shadowOpacity = 0.65;
        break;

      case 'chair':
        // Chairs sit slightly off-center in the lower-middle portion
        placement.scale = 0.35;
        placement.width = Math.round(width * placement.scale);
        placement.height = Math.round(placement.width * 1.1);
        placement.x = Math.round(width * 0.28); // Position to left-center
        placement.y = Math.round(height * 0.55);
        placement.anchorPoint = 'bottom-center';
        placement.shadowOpacity = 0.5;
        break;

      case 'table':
      case 'storage':
        // Tables and storage items are placed centrally in the lower third
        placement.scale = 0.5;
        placement.width = Math.round(width * placement.scale);
        placement.height = Math.round(placement.width * 0.65);
        placement.x = Math.round((width - placement.width) / 2);
        placement.y = Math.round(height * 0.58);
        placement.anchorPoint = 'bottom-center';
        placement.shadowOpacity = 0.7;
        break;

      case 'lighting':
        // Lamps stand tall on the sides, typically near the right or left margins
        placement.scale = 0.28;
        placement.width = Math.round(width * placement.scale);
        placement.height = Math.round(placement.width * 1.85); // Tall aspect
        placement.x = Math.round(width * 0.72); // Right corner boundary
        placement.y = Math.round(height * 0.42); // Reaches high up
        placement.anchorPoint = 'bottom-right';
        placement.shadowOpacity = 0.35;
        break;

      default:
        // Generic fallback placement
        placement.scale = 0.4;
        placement.width = Math.round(width * placement.scale);
        placement.height = Math.round(placement.width * 0.8);
        placement.x = Math.round((width - placement.width) / 2);
        placement.y = Math.round(height * 0.55);
        placement.anchorPoint = 'bottom-center';
    }

    // Adjust vertical coordinate relative to the horizon line (focal point) to prevent floating
    const floorLimit = height * 0.88;
    const ceilingLimit = height * 0.15; // Allow taller elements to reach higher up (e.g. lamps, high furniture)
    
    // Safety check bounds: first prevent going above ceiling limit
    if (placement.y < ceilingLimit) {
      placement.y = ceilingLimit;
    }
    
    // Then ensure it doesn't overflow the floorLimit at the bottom
    if (placement.y + placement.height > floorLimit) {
      placement.y = floorLimit - placement.height;
    }
    
    // Final absolute safety bounds check to ensure it stays on canvas
    if (placement.y < 0) {
      placement.y = 0;
    }

    logger.info('Calculated placement layout successfully', placement);
    return placement;
  }
};

export default placementEngine;
