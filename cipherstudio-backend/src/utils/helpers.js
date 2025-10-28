import jwt from 'jsonwebtoken';

// Generate JWT token
export const generateToken = (payload, expiresIn = '7d') => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn,
    issuer: 'cipherstudio-api',
    audience: 'cipherstudio-client'
  });
};

// Generate access and refresh tokens
export const generateTokens = (userId) => {
  const payload = { id: userId };
  
  const accessToken = generateToken(payload, '15m'); // Short-lived access token
  const refreshToken = generateToken(payload, '7d');  // Long-lived refresh token
  
  return { accessToken, refreshToken };
};

// Verify JWT token
export const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    throw error;
  }
};

// Generate random string for various purposes
export const generateRandomString = (length = 32) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Create standard API response format
export const createResponse = (success = true, message = '', data = null, meta = null) => {
  const response = {
    success,
    message,
    timestamp: new Date().toISOString()
  };
  
  if (data !== null) {
    response.data = data;
  }
  
  if (meta !== null) {
    response.meta = meta;
  }
  
  return response;
};

// Handle async errors in controllers
export const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Validate email format
export const isValidEmail = (email) => {
  const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
  return emailRegex.test(email);
};

// Validate password strength
export const validatePassword = (password) => {
  const minLength = 6;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  
  const errors = [];
  
  if (password.length < minLength) {
    errors.push(`Password must be at least ${minLength} characters long`);
  }
  
  // Optional: Add more strict requirements
  // if (!hasUpperCase) errors.push('Password must contain at least one uppercase letter');
  // if (!hasLowerCase) errors.push('Password must contain at least one lowercase letter');
  // if (!hasNumbers) errors.push('Password must contain at least one number');
  // if (!hasSpecialChar) errors.push('Password must contain at least one special character');
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// Sanitize filename
export const sanitizeFilename = (filename) => {
  // Remove or replace invalid characters
  return filename
    .replace(/[<>:"/\\|?*]/g, '') // Remove invalid characters
    .replace(/\s+/g, '_') // Replace spaces with underscores
    .replace(/\.+/g, '.') // Replace multiple dots with single dot
    .trim();
};

// Get file extension
export const getFileExtension = (filename) => {
  return filename.split('.').pop().toLowerCase();
};

// Check if file type is allowed
export const isAllowedFileType = (filename) => {
  const allowedExtensions = [
    'js', 'jsx', 'ts', 'tsx', 'html', 'htm', 'css', 'scss', 'sass',
    'json', 'xml', 'md', 'markdown', 'txt', 'yml', 'yaml',
    'py', 'java', 'c', 'cpp', 'php', 'rb', 'go', 'rs', 'sh', 'sql'
  ];
  
  const extension = getFileExtension(filename);
  return allowedExtensions.includes(extension);
};

// Format file size
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// Pagination helper
export const paginate = (page = 1, limit = 10) => {
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit))); // Max 100 items per page
  const skip = (pageNum - 1) * limitNum;
  
  return {
    page: pageNum,
    limit: limitNum,
    skip
  };
};

// Create pagination metadata
export const createPaginationMeta = (total, page, limit) => {
  const totalPages = Math.ceil(total / limit);
  
  return {
    total,
    page,
    limit,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
    nextPage: page < totalPages ? page + 1 : null,
    prevPage: page > 1 ? page - 1 : null
  };
};

// Deep merge objects
export const deepMerge = (target, source) => {
  const output = { ...target };
  
  if (isObject(target) && isObject(source)) {
    Object.keys(source).forEach(key => {
      if (isObject(source[key])) {
        if (!(key in target)) {
          Object.assign(output, { [key]: source[key] });
        } else {
          output[key] = deepMerge(target[key], source[key]);
        }
      } else {
        Object.assign(output, { [key]: source[key] });
      }
    });
  }
  
  return output;
};

// Check if value is an object
const isObject = (item) => {
  return item && typeof item === 'object' && !Array.isArray(item);
};

// Generate project template structure
export const getProjectTemplate = (templateType) => {
  const templates = {
    react: [
      {
        name: 'src',
        type: 'folder',
        children: [
          {
            name: 'App.js',
            type: 'file',
            content: `import React from 'react';\n\nfunction App() {\n  return (\n    <div className="App">\n      <header className="App-header">\n        <h1>Welcome to CipherStudio!</h1>\n        <p>Start building your React app here.</p>\n      </header>\n    </div>\n  );\n}\n\nexport default App;`
          },
          {
            name: 'index.js',
            type: 'file',
            content: `import React from 'react';\nimport ReactDOM from 'react-dom/client';\nimport App from './App';\n\nconst root = ReactDOM.createRoot(document.getElementById('root'));\nroot.render(<App />);`
          },
          {
            name: 'App.css',
            type: 'file',
            content: `.App {\n  text-align: center;\n}\n\n.App-header {\n  background-color: #282c34;\n  padding: 20px;\n  color: white;\n}\n\n.App-header h1 {\n  margin: 0 0 1rem 0;\n}`
          }
        ]
      },
      {
        name: 'package.json',
        type: 'file',
        content: `{\n  "name": "cipherstudio-project",\n  "version": "1.0.0",\n  "dependencies": {\n    "react": "^18.2.0",\n    "react-dom": "^18.2.0"\n  }\n}`
      }
    ],
    'vanilla-js': [
      {
        name: 'index.html',
        type: 'file',
        content: `<!DOCTYPE html>\n<html lang="en">\n<head>\n    <meta charset="UTF-8">\n    <meta name="viewport" content="width=device-width, initial-scale=1.0">\n    <title>CipherStudio Project</title>\n    <link rel="stylesheet" href="style.css">\n</head>\n<body>\n    <div id="app">\n        <h1>Hello, CipherStudio!</h1>\n        <p>Start building your JavaScript app here.</p>\n    </div>\n    <script src="script.js"></script>\n</body>\n</html>`
      },
      {
        name: 'script.js',
        type: 'file',
        content: `// Welcome to CipherStudio!\nconsole.log('Hello, CipherStudio!');\n\n// Add your JavaScript code here\ndocument.addEventListener('DOMContentLoaded', function() {\n    const app = document.getElementById('app');\n    // Your code here\n});`
      },
      {
        name: 'style.css',
        type: 'file',
        content: `/* CipherStudio Project Styles */\nbody {\n    font-family: Arial, sans-serif;\n    margin: 0;\n    padding: 20px;\n    background-color: #f5f5f5;\n}\n\n#app {\n    max-width: 800px;\n    margin: 0 auto;\n    background: white;\n    padding: 2rem;\n    border-radius: 8px;\n    box-shadow: 0 2px 10px rgba(0,0,0,0.1);\n}\n\nh1 {\n    color: #333;\n    text-align: center;\n}`
      }
    ]
  };
  
  return templates[templateType] || templates.react;
};

export default {
  generateToken,
  generateTokens,
  verifyToken,
  generateRandomString,
  createResponse,
  asyncHandler,
  isValidEmail,
  validatePassword,
  sanitizeFilename,
  getFileExtension,
  isAllowedFileType,
  formatFileSize,
  paginate,
  createPaginationMeta,
  deepMerge,
  getProjectTemplate
};