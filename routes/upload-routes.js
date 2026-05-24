import express from 'express';
import multer from 'multer';
import path from 'path';
import config from '../server-configs.js';
import ApiResponse from '../utils/api-response.js';
import { generateUniqueFilename } from '../utils/file-utils.js';
import logger from '../utils/logger.js';

const router = express.Router();

// Configure storage strategy for uploaded room backdrops
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, config.paths.uploads);
  },
  filename: (req, file, cb) => {
    const filename = generateUniqueFilename(file.originalname, 'upload_room_');
    cb(null, filename);
  }
});

// Configure file filters
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp/;
  const mimeType = allowedTypes.test(file.mimetype);
  const extName = allowedTypes.test(path.extname(file.originalname).toLowerCase());

  if (mimeType && extName) {
    return cb(null, true);
  }
  cb(new Error('Invalid file format. Only JPEG, PNG, and WebP are allowed.'));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
}).single('roomImage');

router.post('/upload-room', (req, res) => {
  upload(req, res, (err) => {
    if (err) {
      logger.error('Multer file upload failed', err);
      return ApiResponse.error(res, `Upload failed: ${err.message}`, null, 400);
    }

    if (!req.file) {
      return ApiResponse.error(res, 'No room image was provided in the upload request.', null, 400);
    }

    logger.info(`Successfully stored uploaded room image: ${req.file.filename}`);
    
    // Send relative URL and absolute path for operational orchestration
    const relativeUrl = `/storage/uploads/${req.file.filename}`;
    
    return ApiResponse.success(res, 'Room backdrop uploaded successfully', {
      filename: req.file.filename,
      relativeUrl,
      absolutePath: req.file.path
    }, 201);
  });
});

export default router;
