const express = require('express');
const router = express.Router();
const fileNoteController = require('../controllers/fileNoteController');
const { optionalAuth, requireAuth } = require('../middlewares/auth');
const { writeRateLimit } = require('../middlewares/rateLimit');
const { uploadSingleFile } = require('../config/fileStorage');

router.get('/', optionalAuth, fileNoteController.listFiles);
router.post('/', writeRateLimit, requireAuth, uploadSingleFile, fileNoteController.uploadFile);
router.get('/:id/download', optionalAuth, fileNoteController.downloadFile);
router.put('/:id', writeRateLimit, requireAuth, fileNoteController.updateFile);
router.delete('/:id', writeRateLimit, requireAuth, fileNoteController.deleteFile);

module.exports = router;
