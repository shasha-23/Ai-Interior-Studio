import fs from 'fs';
import path from 'path';
import config from '../server-configs.js';
import logger from './logger.js';

export const ensureDirectoriesExist = () => {
  const dirs = [
    config.paths.storage,
    config.paths.uploads,
    config.paths.generated,
    config.paths.temp,
    path.join(config.paths.public, 'css'),
    path.join(config.paths.public, 'js'),
    path.join(config.paths.public, 'pages'),
    path.join(config.paths.public, 'assets'),
    path.join(config.paths.public, 'assets', 'products') // For default catalog items
  ];

  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      logger.info(`Directory created: ${dir}`);
    }
  });
};

export const generateUniqueFilename = (originalName, prefix = '') => {
  const ext = path.extname(originalName) || '.png';
  const basename = path.basename(originalName, ext).replace(/[^a-zA-Z0-9]/g, '_');
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000);
  return `${prefix}${basename}_${timestamp}_${random}${ext}`;
};

export const cleanupTempFiles = async (maxAgeMinutes = 60) => {
  const dirs = [config.paths.temp, config.paths.uploads];
  const now = Date.now();
  const maxAgeMs = maxAgeMinutes * 60 * 1000;

  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;

    try {
      const files = fs.readdirSync(dir);
      for (const file of files) {
        // Skip placeholders
        if (file === '.gitkeep') continue;

        const filePath = path.join(dir, file);
        const stats = fs.statSync(filePath);
        const fileAgeMs = now - stats.mtimeMs;

        if (fileAgeMs > maxAgeMs) {
          fs.unlinkSync(filePath);
          logger.info(`Cleaned up temp file: ${filePath}`);
        }
      }
    } catch (error) {
      logger.error(`Error during directory cleanup for ${dir}`, error);
    }
  }
};
