import express from 'express';
import path from 'path';
import fs from 'fs';
import config from './server-configs.js';
import { ensureDirectoriesExist, cleanupTempFiles } from './utils/file-utils.js';
import productsService from './services/zoho/products-service.js';
import logger from './utils/logger.js';

// Route imports
import uploadRoutes from './routes/upload-routes.js';
import zohoRoutes from './routes/zoho-routes.js';
import aiRoutes from './routes/ai-routes.js';

const app = express();

// Initialize backend directories
ensureDirectoriesExist();

// Programmatically draw and initialize transparent catalog assets if missing
productsService.initializeCatalogAssets();

// Global Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static website folders
app.use(express.static(config.paths.public));

// Serve storage folders to client for image displays
app.use('/storage', express.static(config.paths.storage));

// Root redirect to dashboard page
app.get('/', (req, res) => {
  res.redirect('/pages/dashboard.html');
});

// API Routes mounting
app.use('/api', uploadRoutes);
app.use('/api/zoho', zohoRoutes);
app.use('/api/ai', aiRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
  logger.error('Unhandled Server Exception', err);
  res.status(500).json({
    success: false,
    message: 'An internal server error occurred',
    error: config.env === 'development' ? err.message : {}
  });
});

// Start the server
const server = app.listen(config.port, () => {
  const timestamp = new Date().toISOString();
  console.log(`
============================================================
  ZF Commerce AI Interior Studio Backend Server Booted
============================================================
  Time:        ${timestamp}
  Port:        ${config.port}
  Environment: ${config.env}
  Zoho Auth:   ${config.zoho.useMock ? 'Mock Fallback Mode Enabled' : 'Live Mode (Production)'}
  Local URL:   http://localhost:${config.port}
============================================================
  `);
  
  // Perform a fast initial temp files sweep on boot
  cleanupTempFiles(120).catch(err => logger.error('Initial file sweep failed', err));
});

// Handle graceful terminations
process.on('SIGTERM', () => {
  logger.info('SIGTERM received. Shutting down gracefully.');
  server.close(() => {
    logger.info('Server process terminated.');
    process.exit(0);
  });
});

export default app;
