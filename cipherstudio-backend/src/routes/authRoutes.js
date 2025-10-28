import express from 'express';
import authController from '../controllers/authController.js';
import { protect as authenticateToken } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = express.Router();

// Public routes (no authentication required)
router.post('/register', validateRequest('register'), authController.register);
router.post('/login', validateRequest('login'), authController.login);
router.post('/refresh-token', validateRequest('refreshToken'), authController.refreshToken);

// Protected routes (authentication required)
router.use(authenticateToken); // Apply authentication middleware to all routes below

router.post('/logout', authController.logout);
router.get('/profile', authController.getProfile);
router.put('/profile', validateRequest('updateProfile'), authController.updateProfile);
router.put('/change-password', validateRequest('changePassword'), authController.changePassword);
router.delete('/account', validateRequest('deleteAccount'), authController.deleteAccount);
router.get('/stats', authController.getStats);

export default router;