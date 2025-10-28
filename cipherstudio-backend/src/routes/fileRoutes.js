import express from 'express';
import fileController from '../controllers/fileController.js';
import { protect as authenticateToken } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// File routes
router.get('/projects/:projectId/files', fileController.getProjectFiles); // Get all files in project
router.post('/projects/:projectId/files', validateRequest('createFile'), fileController.createFile); // Create file
router.get('/projects/:projectId/files/search', fileController.searchFiles); // Search files

router.get('/projects/:projectId/files/:fileId', fileController.getFile); // Get file content
router.put('/projects/:projectId/files/:fileId', validateRequest('updateFile'), fileController.updateFile); // Update file
router.delete('/projects/:projectId/files/:fileId', fileController.deleteFile); // Delete file

// File operations
router.post('/projects/:projectId/files/:fileId/move', validateRequest('moveFile'), fileController.moveFile); // Move file
router.post('/projects/:projectId/files/:fileId/copy', validateRequest('copyFile'), fileController.copyFile); // Copy file

export default router;