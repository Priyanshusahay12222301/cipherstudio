import express from 'express';
import projectController from '../controllers/projectController.js';
import { protect as authenticateToken, checkOwnership } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Project routes
router.get('/public', projectController.getPublicProjects); // Get public projects
router.get('/', projectController.getProjects); // Get user's projects
router.post('/', validateRequest('createProject'), projectController.createProject); // Create project

router.get('/:id', projectController.getProject); // Get single project
router.put('/:id', validateRequest('updateProject'), projectController.updateProject); // Update project
router.delete('/:id', projectController.deleteProject); // Delete project

// Collaboration routes
router.post('/:id/collaborators', validateRequest('addCollaborator'), projectController.addCollaborator);
router.put('/:id/collaborators/:collaboratorId', validateRequest('updateCollaborator'), projectController.updateCollaborator);
router.delete('/:id/collaborators/:collaboratorId', projectController.removeCollaborator);

// Fork project
router.post('/:id/fork', validateRequest('forkProject'), projectController.forkProject);

export default router;