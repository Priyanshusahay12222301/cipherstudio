import User from '../models/User.js';
import { createResponse, generateTokens, isValidEmail, validatePassword, asyncHandler } from '../utils/helpers.js';
import { createError, ErrorCodes, AuthenticationError, ValidationError, ConflictError } from '../utils/errors.js';
import bcrypt from 'bcrypt';

// Register new user
export const register = asyncHandler(async (req, res) => {
  const { username, email, password, fullName, preferences } = req.body;

  // Validate required fields
  if (!username || !email || !password) {
    throw new ValidationError('Username, email, and password are required');
  }

  // Validate email format
  if (!isValidEmail(email)) {
    throw new ValidationError('Invalid email format');
  }

  // Validate password strength
  const passwordValidation = validatePassword(password);
  if (!passwordValidation.isValid) {
    throw new ValidationError(passwordValidation.errors.join(', '));
  }

  // Check if user already exists
  const existingUser = await User.findOne({
    $or: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }]
  });

  if (existingUser) {
    if (existingUser.email === email.toLowerCase()) {
      throw createError(ErrorCodes.EMAIL_ALREADY_EXISTS);
    }
    throw createError(ErrorCodes.USERNAME_ALREADY_EXISTS);
  }

  // Create new user
  const userData = {
    username: username.toLowerCase(),
    email: email.toLowerCase(),
    password,
    fullName: fullName || username,
    preferences: {
      theme: 'dark',
      fontSize: 14,
      tabSize: 2,
      wordWrap: true,
      minimap: true,
      ...preferences
    }
  };

  const user = new User(userData);
  await user.save();

  // Generate tokens
  const { accessToken, refreshToken } = generateTokens(user._id);

  // Update user with refresh token
  user.refreshTokens.push({
    token: refreshToken,
    createdAt: new Date()
  });
  await user.save();

  // Remove sensitive information
  const userResponse = user.toJSON();
  delete userResponse.password;
  delete userResponse.refreshTokens;

  res.status(201).json(
    createResponse(true, 'User registered successfully', {
      user: userResponse,
      tokens: {
        accessToken,
        refreshToken
      }
    })
  );
});

// Login user
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Validate required fields
  if (!email || !password) {
    throw new ValidationError('Email and password are required');
  }

  // Find user by email or username
  const user = await User.findOne({
    $or: [
      { email: email.toLowerCase() },
      { username: email.toLowerCase() }
    ]
  }).select('+password +refreshTokens');

  if (!user) {
    throw createError(ErrorCodes.INVALID_CREDENTIALS);
  }

  // Check password
  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw createError(ErrorCodes.INVALID_CREDENTIALS);
  }

  // Generate tokens
  const { accessToken, refreshToken } = generateTokens(user._id);

  // Clean up old refresh tokens (keep only last 5)
  user.refreshTokens = user.refreshTokens
    .filter(tokenObj => tokenObj.createdAt > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)) // Remove tokens older than 7 days
    .slice(-4); // Keep only 4 recent tokens

  // Add new refresh token
  user.refreshTokens.push({
    token: refreshToken,
    createdAt: new Date()
  });

  // Update last login
  user.lastLogin = new Date();
  await user.save();

  // Remove sensitive information
  const userResponse = user.toJSON();
  delete userResponse.password;
  delete userResponse.refreshTokens;

  res.json(
    createResponse(true, 'Login successful', {
      user: userResponse,
      tokens: {
        accessToken,
        refreshToken
      }
    })
  );
});

// Refresh access token
export const refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken: token } = req.body;

  if (!token) {
    throw new ValidationError('Refresh token is required');
  }

  // Find user with this refresh token
  const user = await User.findOne({
    'refreshTokens.token': token
  }).select('+refreshTokens');

  if (!user) {
    throw createError(ErrorCodes.TOKEN_INVALID, 'Invalid refresh token');
  }

  // Check if token is expired (7 days)
  const tokenObj = user.refreshTokens.find(t => t.token === token);
  const tokenAge = Date.now() - tokenObj.createdAt.getTime();
  const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days

  if (tokenAge > maxAge) {
    // Remove expired token
    user.refreshTokens = user.refreshTokens.filter(t => t.token !== token);
    await user.save();
    throw createError(ErrorCodes.TOKEN_EXPIRED);
  }

  // Generate new tokens
  const { accessToken, refreshToken: newRefreshToken } = generateTokens(user._id);

  // Replace old refresh token with new one
  user.refreshTokens = user.refreshTokens.filter(t => t.token !== token);
  user.refreshTokens.push({
    token: newRefreshToken,
    createdAt: new Date()
  });
  await user.save();

  res.json(
    createResponse(true, 'Token refreshed successfully', {
      tokens: {
        accessToken,
        refreshToken: newRefreshToken
      }
    })
  );
});

// Logout user
export const logout = asyncHandler(async (req, res) => {
  const { refreshToken: token } = req.body;
  const userId = req.user.id;

  if (token) {
    // Remove specific refresh token
    await User.findByIdAndUpdate(userId, {
      $pull: {
        refreshTokens: { token }
      }
    });
  } else {
    // Remove all refresh tokens for this user
    await User.findByIdAndUpdate(userId, {
      $set: {
        refreshTokens: []
      }
    });
  }

  res.json(
    createResponse(true, 'Logout successful')
  );
});

// Get current user profile
export const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  
  if (!user) {
    throw createError(ErrorCodes.USER_NOT_FOUND);
  }

  res.json(
    createResponse(true, 'Profile retrieved successfully', { user })
  );
});

// Update user profile
export const updateProfile = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { fullName, preferences, bio, avatar } = req.body;

  const updateData = {};
  
  if (fullName !== undefined) updateData.fullName = fullName;
  if (bio !== undefined) updateData.bio = bio;
  if (avatar !== undefined) updateData.avatar = avatar;
  if (preferences !== undefined) {
    // Merge preferences with existing ones
    const user = await User.findById(userId);
    updateData.preferences = {
      ...user.preferences,
      ...preferences
    };
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $set: updateData },
    { new: true, runValidators: true }
  );

  if (!user) {
    throw createError(ErrorCodes.USER_NOT_FOUND);
  }

  res.json(
    createResponse(true, 'Profile updated successfully', { user })
  );
});

// Change password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user.id;

  if (!currentPassword || !newPassword) {
    throw new ValidationError('Current password and new password are required');
  }

  // Validate new password strength
  const passwordValidation = validatePassword(newPassword);
  if (!passwordValidation.isValid) {
    throw new ValidationError(passwordValidation.errors.join(', '));
  }

  // Get user with password
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw createError(ErrorCodes.USER_NOT_FOUND);
  }

  // Verify current password
  const isCurrentPasswordValid = await user.comparePassword(currentPassword);
  if (!isCurrentPasswordValid) {
    throw new ValidationError('Current password is incorrect');
  }

  // Update password
  user.password = newPassword;
  await user.save();

  // Invalidate all refresh tokens (force re-login on all devices)
  user.refreshTokens = [];
  await user.save();

  res.json(
    createResponse(true, 'Password changed successfully')
  );
});

// Delete user account
export const deleteAccount = asyncHandler(async (req, res) => {
  const { password } = req.body;
  const userId = req.user.id;

  if (!password) {
    throw new ValidationError('Password confirmation is required');
  }

  // Get user with password
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw createError(ErrorCodes.USER_NOT_FOUND);
  }

  // Verify password
  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ValidationError('Password is incorrect');
  }

  // TODO: In a real application, you might want to:
  // 1. Delete or transfer user's projects
  // 2. Clean up any uploaded files
  // 3. Cancel subscriptions
  // 4. Soft delete instead of hard delete

  await User.findByIdAndDelete(userId);

  res.json(
    createResponse(true, 'Account deleted successfully')
  );
});

// Get user statistics
export const getStats = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  // Import Project model here to avoid circular dependency
  const { default: Project } = await import('../models/Project.js');

  const stats = await Promise.all([
    Project.countDocuments({ owner: userId }),
    Project.countDocuments({ 'collaborators.user': userId }),
    User.findById(userId).select('createdAt lastLogin')
  ]);

  const [ownedProjects, collaboratedProjects, userInfo] = stats;

  res.json(
    createResponse(true, 'User statistics retrieved successfully', {
      stats: {
        ownedProjects,
        collaboratedProjects,
        totalProjects: ownedProjects + collaboratedProjects,
        memberSince: userInfo.createdAt,
        lastLogin: userInfo.lastLogin
      }
    })
  );
});

export default {
  register,
  login,
  refreshToken,
  logout,
  getProfile,
  updateProfile,
  changePassword,
  deleteAccount,
  getStats
};