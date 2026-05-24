import express from 'express';
import path from 'path';
import config from '../server-configs.js';
import renderOrchestrator from '../services/ai/render-orchestrator.js';
import productsService from '../services/zoho/products-service.js';
import ApiResponse from '../utils/api-response.js';
import logger from '../utils/logger.js';

const router = express.Router();

// Helper to translate relative uploaded room url back to absolute filesystem path
const resolveRoomPath = (relativeUrl) => {
  const filename = path.basename(relativeUrl);
  return path.join(config.paths.uploads, filename);
};

// 1. Core AI Generation pipeline endpoint
router.post('/generate-room', async (req, res) => {
  const {
    roomImageUrl,
    productId,
    style,
    roomType,
    seed
  } = req.body;

  if (!roomImageUrl || !productId) {
    return ApiResponse.error(res, 'Missing required parameters: roomImageUrl and productId are mandatory.', null, 400);
  }

  // Generate unique session identifier for logger step-tracking
  const sessionId = `sess_render_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

  try {
    // Resolve standard catalog product details
    const product = await productsService.getProductById(productId);
    if (!product) {
      return ApiResponse.error(res, `Selected product catalog ID '${productId}' was not found.`, null, 404);
    }

    const roomImagePath = resolveRoomPath(roomImageUrl);

    // Run orchestrator asynchronously or synchronously. 
    // Express responds with the active session ID instantly, and client starts polling logs,
    // OR we can run synchronously and return the results directly while showing log updates!
    // A highly robust way to implement this in a single-instance Express backend (to avoid timeouts)
    // is to immediately launch the process and return the session ID so the front-end handles 
    // real-time log polling, OR trigger it and poll. Let's start the process in the background
    // and let the client read the log steps, while ALSO completing the promise. 
    // To make it super simple and reliable without complex WebSockets, we will trigger it in the background
    // and save the final result in the log state once completed!
    
    // Launch pipeline in background to keep HTTP responses immediate and prevent gateway timeouts
    renderOrchestrator.orchestrateRender({
      sessionId,
      roomImagePath,
      productAssetPath: product.imageUrl,
      productName: product.name,
      productCategory: product.category,
      productColor: product.color,
      style: style || config.defaults.style,
      roomType: roomType || config.defaults.roomType,
      seed: seed !== undefined ? seed : null
    }).catch(err => {
      logger.error(`Background generation failed for session: ${sessionId}`, err);
    });

    return ApiResponse.success(res, 'AI Interior Visualization pipeline initiated in background', {
      sessionId
    }, 202);

  } catch (error) {
    logger.error('Failed to initiate room generation workflow', error);
    return ApiResponse.error(res, `Failed to initialize pipeline: ${error.message}`, error);
  }
});

// 2. Regenerate design variations using new seeds or styles
router.post('/regenerate', async (req, res) => {
  const {
    roomImageUrl,
    productId,
    style,
    roomType
  } = req.body;

  if (!roomImageUrl || !productId) {
    return ApiResponse.error(res, 'Missing required parameters for variation generation.', null, 400);
  }

  const sessionId = `sess_regen_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const randomSeed = Math.floor(Math.random() * 999999);

  try {
    const product = await productsService.getProductById(productId);
    if (!product) {
      return ApiResponse.error(res, `Catalog product ID '${productId}' was not found.`, null, 404);
    }

    const roomImagePath = resolveRoomPath(roomImageUrl);

    renderOrchestrator.orchestrateRender({
      sessionId,
      roomImagePath,
      productAssetPath: product.imageUrl,
      productName: product.name,
      productCategory: product.category,
      productColor: product.color,
      style: style || config.defaults.style,
      roomType: roomType || config.defaults.roomType,
      seed: randomSeed
    }).catch(err => {
      logger.error(`Background regeneration failed for session: ${sessionId}`, err);
    });

    return ApiResponse.success(res, 'AI Interior Variation pipeline initiated', {
      sessionId,
      seed: randomSeed
    }, 202);
  } catch (error) {
    logger.error('Failed to initiate variation workflow', error);
    return ApiResponse.error(res, `Failed to initialize regeneration: ${error.message}`, error);
  }
});

// 3. Real-time Logs query endpoint
router.get('/logs/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  const steps = logger.getPipelineLogs(sessionId);

  if (!steps || steps.length === 0) {
    return ApiResponse.error(res, `No active logs found for session '${sessionId}'`, null, 404);
  }

  return ApiResponse.success(res, 'Pipeline progress fetched successfully', {
    sessionId,
    steps,
    isComplete: steps.some(s => s.stage === 'FINALIZATION' && s.status === 'completed'),
    isFailed: steps.some(s => s.status === 'failed'),
    result: steps.find(s => s.stage === 'FINALIZATION' && s.status === 'completed') || null
  });
});

export default router;
