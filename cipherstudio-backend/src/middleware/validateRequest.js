import { ValidationError } from '../utils/errors.js';
import { isValidEmail, validatePassword } from '../utils/helpers.js';

// Validation schemas for different routes
const validationSchemas = {
  register: (body) => {
    const errors = [];
    
    if (!body.username) {
      errors.push('Username is required');
    } else if (body.username.length < 3 || body.username.length > 30) {
      errors.push('Username must be between 3 and 30 characters');
    } else if (!/^[a-zA-Z0-9_-]+$/.test(body.username)) {
      errors.push('Username can only contain letters, numbers, hyphens, and underscores');
    }
    
    if (!body.email) {
      errors.push('Email is required');
    } else if (!isValidEmail(body.email)) {
      errors.push('Invalid email format');
    }
    
    if (!body.password) {
      errors.push('Password is required');
    } else {
      const passwordValidation = validatePassword(body.password);
      if (!passwordValidation.isValid) {
        errors.push(...passwordValidation.errors);
      }
    }
    
    if (body.fullName && body.fullName.length > 100) {
      errors.push('Full name must be less than 100 characters');
    }
    
    return errors;
  },

  login: (body) => {
    const errors = [];
    
    if (!body.email) {
      errors.push('Email is required');
    }
    
    if (!body.password) {
      errors.push('Password is required');
    }
    
    return errors;
  },

  refreshToken: (body) => {
    const errors = [];
    
    if (!body.refreshToken) {
      errors.push('Refresh token is required');
    }
    
    return errors;
  },

  updateProfile: (body) => {
    const errors = [];
    
    if (body.fullName !== undefined) {
      if (typeof body.fullName !== 'string') {
        errors.push('Full name must be a string');
      } else if (body.fullName.length > 100) {
        errors.push('Full name must be less than 100 characters');
      }
    }
    
    if (body.bio !== undefined) {
      if (typeof body.bio !== 'string') {
        errors.push('Bio must be a string');
      } else if (body.bio.length > 500) {
        errors.push('Bio must be less than 500 characters');
      }
    }
    
    if (body.preferences !== undefined && typeof body.preferences !== 'object') {
      errors.push('Preferences must be an object');
    }
    
    return errors;
  },

  changePassword: (body) => {
    const errors = [];
    
    if (!body.currentPassword) {
      errors.push('Current password is required');
    }
    
    if (!body.newPassword) {
      errors.push('New password is required');
    } else {
      const passwordValidation = validatePassword(body.newPassword);
      if (!passwordValidation.isValid) {
        errors.push(...passwordValidation.errors);
      }
    }
    
    if (body.currentPassword === body.newPassword) {
      errors.push('New password must be different from current password');
    }
    
    return errors;
  },

  deleteAccount: (body) => {
    const errors = [];
    
    if (!body.password) {
      errors.push('Password confirmation is required');
    }
    
    return errors;
  },

  createProject: (body) => {
    const errors = [];
    
    if (!body.name) {
      errors.push('Project name is required');
    } else if (body.name.length < 1 || body.name.length > 100) {
      errors.push('Project name must be between 1 and 100 characters');
    } else if (!/^[a-zA-Z0-9\s\-_\.]+$/.test(body.name)) {
      errors.push('Project name can only contain letters, numbers, spaces, hyphens, underscores, and dots');
    }
    
    if (body.description !== undefined) {
      if (typeof body.description !== 'string') {
        errors.push('Description must be a string');
      } else if (body.description.length > 500) {
        errors.push('Description must be less than 500 characters');
      }
    }
    
    if (body.template !== undefined) {
      const allowedTemplates = ['react', 'vanilla-js', 'vue', 'angular', 'nodejs'];
      if (!allowedTemplates.includes(body.template)) {
        errors.push('Invalid template type');
      }
    }
    
    if (body.language !== undefined) {
      const allowedLanguages = ['javascript', 'typescript', 'python', 'java', 'html', 'css'];
      if (!allowedLanguages.includes(body.language)) {
        errors.push('Invalid language');
      }
    }
    
    if (body.isPublic !== undefined && typeof body.isPublic !== 'boolean') {
      errors.push('isPublic must be a boolean');
    }
    
    return errors;
  },

  updateProject: (body) => {
    const errors = [];
    
    if (body.name !== undefined) {
      if (!body.name) {
        errors.push('Project name cannot be empty');
      } else if (body.name.length > 100) {
        errors.push('Project name must be less than 100 characters');
      } else if (!/^[a-zA-Z0-9\s\-_\.]+$/.test(body.name)) {
        errors.push('Project name can only contain letters, numbers, spaces, hyphens, underscores, and dots');
      }
    }
    
    if (body.description !== undefined) {
      if (typeof body.description !== 'string') {
        errors.push('Description must be a string');
      } else if (body.description.length > 500) {
        errors.push('Description must be less than 500 characters');
      }
    }
    
    if (body.isPublic !== undefined && typeof body.isPublic !== 'boolean') {
      errors.push('isPublic must be a boolean');
    }
    
    if (body.settings !== undefined && typeof body.settings !== 'object') {
      errors.push('Settings must be an object');
    }
    
    return errors;
  },

  addCollaborator: (body) => {
    const errors = [];
    
    if (!body.userId) {
      errors.push('User ID is required');
    } else if (typeof body.userId !== 'string' || body.userId.length !== 24) {
      errors.push('Invalid user ID format');
    }
    
    if (body.permission !== undefined) {
      const allowedPermissions = ['viewer', 'editor', 'admin'];
      if (!allowedPermissions.includes(body.permission)) {
        errors.push('Invalid permission level');
      }
    }
    
    return errors;
  },

  updateCollaborator: (body) => {
    const errors = [];
    
    if (!body.permission) {
      errors.push('Permission is required');
    } else {
      const allowedPermissions = ['viewer', 'editor', 'admin'];
      if (!allowedPermissions.includes(body.permission)) {
        errors.push('Invalid permission level');
      }
    }
    
    return errors;
  },

  forkProject: (body) => {
    const errors = [];
    
    if (body.name !== undefined) {
      if (typeof body.name !== 'string') {
        errors.push('Name must be a string');
      } else if (body.name.length > 100) {
        errors.push('Project name must be less than 100 characters');
      } else if (!/^[a-zA-Z0-9\s\-_\.]+$/.test(body.name)) {
        errors.push('Project name can only contain letters, numbers, spaces, hyphens, underscores, and dots');
      }
    }
    
    return errors;
  },

  createFile: (body) => {
    const errors = [];
    
    if (!body.name) {
      errors.push('File name is required');
    } else if (body.name.length > 255) {
      errors.push('File name must be less than 255 characters');
    } else if (/[<>:"/\\|?*]/.test(body.name)) {
      errors.push('File name contains invalid characters');
    }
    
    if (body.path !== undefined) {
      if (typeof body.path !== 'string') {
        errors.push('Path must be a string');
      } else if (body.path.length > 500) {
        errors.push('Path must be less than 500 characters');
      }
    }
    
    if (body.type !== undefined) {
      const allowedTypes = ['file', 'folder'];
      if (!allowedTypes.includes(body.type)) {
        errors.push('Invalid file type');
      }
    }
    
    if (body.content !== undefined && typeof body.content !== 'string') {
      errors.push('Content must be a string');
    }
    
    return errors;
  },

  updateFile: (body) => {
    const errors = [];
    
    if (body.name !== undefined) {
      if (!body.name) {
        errors.push('File name cannot be empty');
      } else if (body.name.length > 255) {
        errors.push('File name must be less than 255 characters');
      } else if (/[<>:"/\\|?*]/.test(body.name)) {
        errors.push('File name contains invalid characters');
      }
    }
    
    if (body.content !== undefined && typeof body.content !== 'string') {
      errors.push('Content must be a string');
    }
    
    return errors;
  },

  moveFile: (body) => {
    const errors = [];
    
    if (!body.newPath) {
      errors.push('New path is required');
    } else if (typeof body.newPath !== 'string') {
      errors.push('New path must be a string');
    } else if (body.newPath.length > 500) {
      errors.push('Path must be less than 500 characters');
    }
    
    if (body.newName !== undefined) {
      if (typeof body.newName !== 'string') {
        errors.push('New name must be a string');
      } else if (body.newName.length > 255) {
        errors.push('File name must be less than 255 characters');
      } else if (/[<>:"/\\|?*]/.test(body.newName)) {
        errors.push('File name contains invalid characters');
      }
    }
    
    return errors;
  },

  copyFile: (body) => {
    const errors = [];
    
    if (!body.newPath) {
      errors.push('New path is required');
    } else if (typeof body.newPath !== 'string') {
      errors.push('New path must be a string');
    } else if (body.newPath.length > 500) {
      errors.push('Path must be less than 500 characters');
    }
    
    if (body.newName !== undefined) {
      if (typeof body.newName !== 'string') {
        errors.push('New name must be a string');
      } else if (body.newName.length > 255) {
        errors.push('File name must be less than 255 characters');
      } else if (/[<>:"/\\|?*]/.test(body.newName)) {
        errors.push('File name contains invalid characters');
      }
    }
    
    return errors;
  }
};

// Validation middleware
export const validateRequest = (schemaName) => {
  return (req, res, next) => {
    const schema = validationSchemas[schemaName];
    
    if (!schema) {
      return next(new ValidationError(`Validation schema '${schemaName}' not found`));
    }
    
    const errors = schema(req.body);
    
    if (errors.length > 0) {
      return next(new ValidationError(errors.join('. ')));
    }
    
    next();
  };
};

export default { validateRequest };