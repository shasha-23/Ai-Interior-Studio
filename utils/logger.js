import fs from 'fs';
import path from 'path';

// Memory store for active generation logs to support real-time frontend pooling
const activeLogs = new Map();

const logger = {
  info: (message, meta = {}) => {
    const timestamp = new Date().toISOString();
    console.log(`[INFO] [${timestamp}] ${message}`, Object.keys(meta).length ? meta : '');
  },

  warn: (message, meta = {}) => {
    const timestamp = new Date().toISOString();
    console.warn(`[WARN] [${timestamp}] ${message}`, Object.keys(meta).length ? meta : '');
  },

  error: (message, error = null, meta = {}) => {
    const timestamp = new Date().toISOString();
    console.error(`[ERROR] [${timestamp}] ${message}`, error || '', Object.keys(meta).length ? meta : '');
  },

  // AI Pipeline Logs management
  startPipeline: (sessionId) => {
    activeLogs.set(sessionId, []);
    logger.info(`Starting AI Generation Pipeline for session: ${sessionId}`);
    logger.addPipelineStep(sessionId, 'INITIALIZATION', 'Initializing composition engine', 'pending');
  },

  addPipelineStep: (sessionId, stage, message, status = 'in_progress', extra = {}) => {
    const steps = activeLogs.get(sessionId) || [];
    const timestamp = new Date().toISOString();
    const elapsed = steps.length > 0 
      ? Math.round((new Date() - new Date(steps[0].timestamp)) / 1000) 
      : 0;

    const newStep = {
      timestamp,
      stage,
      message,
      status, // 'in_progress', 'completed', 'failed', 'pending'
      elapsed,
      ...extra
    };

    steps.push(newStep);
    activeLogs.set(sessionId, steps);
    
    // Log to console as well
    logger.info(`[Pipeline: ${sessionId}] [Stage: ${stage}] [${status.toUpperCase()}] ${message}`);
  },

  getPipelineLogs: (sessionId) => {
    return activeLogs.get(sessionId) || [];
  },

  clearPipelineLogs: (sessionId) => {
    activeLogs.delete(sessionId);
  }
};

export default logger;
