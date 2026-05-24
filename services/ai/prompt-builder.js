import logger from '../../utils/logger.js';

const STYLE_TEMPLATES = {
  Scandinavian: 'Scandinavian style, light white oak wood elements, clean walls, soft linen textiles, bright and airy natural light, minimalist hygge atmosphere',
  Industrial: 'Industrial loft style, exposed brick walls, matte black metal accents, rustic wood details, concrete floors, large steel-framed windows, dramatic warm lighting',
  Modern: 'Sleek luxury modern style, high-end clean lines, polished stone floors, delicate metal trims, recessed ambient lighting, large sliding glass doors, spacious open plan',
  Bohemian: 'Bohemian chic style, lush green potted house plants, warm rattan and wicker textures, textured woven rug, layered earth-toned fabrics, bright direct sunlight, organic warmth',
  Traditional: 'Classic traditional style, rich mahogany wood details, elegant crown moldings, brass accents, warm glowing fireplace, cozy upholstered fabrics, sophisticated and timeless'
};

const ROOM_TEMPLATES = {
  'Living Room': 'airy spacious living room, clean hardwood flooring, high ceilings, large accent wall',
  Bedroom: 'serene tranquil bedroom sanctuary, warm ambient illumination, minimalist styling, plush carpets',
  'Dining Room': 'refined modern dining room space, neat flooring, stylish overhead pendant fixture, expansive window view',
  'Office Space': 'organized contemporary home office study, bright light, neat workspace, bookshelves, functional and clean'
};

export const promptBuilder = {
  buildPrompt: (params = {}) => {
    const {
      style = 'Scandinavian',
      roomType = 'Living Room',
      productName = 'sofa',
      productCategory = 'sofa',
      productColor = 'grey',
      customKeywords = ''
    } = params;

    // Retrieve preset styling descriptions or default to Scandi
    const styleDescription = STYLE_TEMPLATES[style] || STYLE_TEMPLATES.Scandinavian;
    const roomDescription = ROOM_TEMPLATES[roomType] || ROOM_TEMPLATES['Living Room'];

    // Construct highly-focused spatial constraints to direct Pollinations AI
    const promptParts = [
      `A premium architectural photography shot of a ${styleDescription} ${roomDescription}.`,
      `The scene is perfectly organized to feature a ${productColor} ${productName} in the interior space, blending seamlessly.`,
      `Include soft, realistic ambient lighting and natural drop-shadows on the flooring to ground the furniture naturally.`,
      `Shot on 35mm lens, f/8 aperture, photorealistic, interior design magazine quality, 8k resolution, elegant, highly detailed.`
    ];

    if (customKeywords) {
      promptParts.push(customKeywords);
    }

    const finalPrompt = promptParts.join(' ').replace(/\s+/g, ' ').trim();
    
    logger.info('Generated customized AI Prompt successfully');
    return finalPrompt;
  }
};

export default promptBuilder;
