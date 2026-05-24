import fs from 'fs';
import path from 'path';
import config from '../../server-configs.js';
import logger from '../../utils/logger.js';

import { generateUniqueFilename } from '../../utils/file-utils.js';

// Import all required pipeline services
import roomAnalyzer from './room-analyzer.js';
import promptBuilder from './prompt-builder.js';
import pollinationsClient from './pollinations-client.js';
import furnitureExtractor from './furniture-extractor.js';
import placementEngine from './placement-engine.js';

import preprocess from '../image/preprocess.js';
import maskGenerator from '../image/mask-generator.js';
import compositionEngine from '../image/composition-engine.js';

export const renderOrchestrator = {
  orchestrateRender: async (params = {}) => {
    const {
      sessionId = `sess_${Date.now()}`,
      roomImagePath,       // Uploaded original room path
      productAssetPath,    // Product catalog image relative path
      productName,
      productCategory,
      productColor,
      style = 'Scandinavian',
      roomType = 'Living Room',
      seed = null
    } = params;

    // Start pipeline logging
    logger.startPipeline(sessionId);

    try {
      // --- STEP 1: PREPROCESS ROOM IMAGE ---
      logger.addPipelineStep(sessionId, 'PREPROCESSING', 'Standardizing uploaded room resolution', 'in_progress');
      const standardRoomFilename = generateUniqueFilename('room.png', 'room_std_');
      const standardRoomPath = path.join(config.paths.temp, standardRoomFilename);
      
      await preprocess.resizeImage(roomImagePath, standardRoomPath, 1024, 768);
      logger.addPipelineStep(sessionId, 'PREPROCESSING', 'Uploaded room successfully resized to standard 1024x768 canvas', 'completed');

      // --- STEP 2: PREPROCESS & EXTRACT PRODUCT ---
      logger.addPipelineStep(sessionId, 'EXTRACTION', `Extracting transparent furniture silhouettes from catalog: ${productName}`, 'in_progress');
      const transparentProductFilename = generateUniqueFilename('product.png', 'prod_trans_');
      const transparentProductPath = path.join(config.paths.temp, transparentProductFilename);

      await furnitureExtractor.extractFurniture(productAssetPath, transparentProductPath);
      logger.addPipelineStep(sessionId, 'EXTRACTION', 'Furniture item isolated from catalog background successfully', 'completed');

      // --- STEP 3: ANALYZE ROOM GEOMETRY ---
      logger.addPipelineStep(sessionId, 'ANALYSIS', 'Analyzing lighting channels, luminosity grids, and camera perspective', 'in_progress');
      const roomAnalysis = await roomAnalyzer.analyzeRoom(standardRoomPath);
      logger.addPipelineStep(sessionId, 'ANALYSIS', `Luminosity: ${roomAnalysis.averageLuminosity}, Light Direction: ${roomAnalysis.detectedLighting}`, 'completed');

      // --- STEP 4: SOLVE SMART PLACEMENT COORDINATES ---
      logger.addPipelineStep(sessionId, 'PLACEMENT', 'Solving perspective scaling and floor positioning anchors', 'in_progress');
      const placement = placementEngine.calculatePlacement(productCategory, roomAnalysis);
      logger.addPipelineStep(sessionId, 'PLACEMENT', `Coordinates solved: x=${placement.x}, y=${placement.y}, scale=${placement.scale}`, 'completed');

      // --- STEP 5: GENERATE ADVANCED AI PROMPT ---
      logger.addPipelineStep(sessionId, 'PROMPTING', 'Formulating structural style prompt optimized for photorealism', 'in_progress');
      const aiPrompt = promptBuilder.buildPrompt({
        style,
        roomType,
        productName,
        productCategory,
        productColor
      });
      logger.addPipelineStep(sessionId, 'PROMPTING', `Prompt formulated: "${aiPrompt}"`, 'completed', { prompt: aiPrompt });

      // --- STEP 6: GENERATE AI RENDER BACKGROUND (POLLINATIONS) ---
      logger.addPipelineStep(sessionId, 'GENERATION', 'Querying Pollinations AI engine for realistic interior backdrop', 'in_progress');
      const selectedSeed = seed !== null ? parseInt(seed) : Math.floor(Math.random() * 1000000);
      
      const generationResult = await pollinationsClient.generateImage(aiPrompt, {
        width: 1024,
        height: 768,
        seed: selectedSeed
      });

      const aiBackgroundFilename = generateUniqueFilename('ai_backdrop.png', 'ai_bg_');
      const aiBackgroundPath = path.join(config.paths.temp, aiBackgroundFilename);
      fs.writeFileSync(aiBackgroundPath, generationResult.buffer);

      logger.addPipelineStep(sessionId, 'GENERATION', `AI background generated successfully. Seed: ${selectedSeed}`, 'completed');

      // --- STEP 7: COMPOSITING & BLENDING ---
      logger.addPipelineStep(sessionId, 'COMPOSITING', 'Stitching background, realistic shadows, and furniture perspective layers', 'in_progress');
      
      const finalRenderFilename = generateUniqueFilename('render.png', 'render_studio_');
      const finalRenderPath = path.join(config.paths.generated, finalRenderFilename);

      await compositionEngine.compositeLayers(
        aiBackgroundPath,
        transparentProductPath,
        placement,
        roomAnalysis,
        finalRenderPath
      );

      logger.addPipelineStep(sessionId, 'COMPOSITING', 'Layer composition finalized with premium highlights and occlusion filters', 'completed');

      // Finish pipeline
      const relativeRenderUrl = `/storage/generated/${finalRenderFilename}`;
      const relativeOriginalUrl = `/storage/uploads/${path.basename(roomImagePath)}`;

      logger.addPipelineStep(sessionId, 'FINALIZATION', 'Rendering complete! Preparing visualization assets.', 'completed', {
        renderUrl: relativeRenderUrl,
        originalUrl: relativeOriginalUrl,
        seed: selectedSeed
      });

      return {
        sessionId,
        renderUrl: relativeRenderUrl,
        originalUrl: relativeOriginalUrl,
        fileName: finalRenderFilename,
        prompt: aiPrompt,
        seed: selectedSeed,
        analysis: roomAnalysis,
        placement
      };
    } catch (error) {
      logger.error(`AI interior render pipeline failed for session ${sessionId}`, error);
      logger.addPipelineStep(sessionId, 'FINALIZATION', `Pipeline failed: ${error.message}`, 'failed');
      throw error;
    }
  }
};

export default renderOrchestrator;
