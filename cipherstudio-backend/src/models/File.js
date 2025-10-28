import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'File name is required'],
    trim: true,
    minlength: [1, 'File name cannot be empty'],
    maxlength: [255, 'File name cannot exceed 255 characters']
  },
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: [true, 'Project ID is required'],
    index: true
  },
  parentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'File',
    default: null,
    index: true
  },
  type: {
    type: String,
    enum: ['file', 'folder'],
    required: [true, 'File type is required'],
    index: true
  },
  extension: {
    type: String,
    trim: true,
    lowercase: true
  },
  mimeType: {
    type: String,
    default: 'text/plain'
  },
  size: {
    type: Number,
    default: 0,
    min: [0, 'File size cannot be negative']
  },
  content: {
    type: String,
    default: ''
  },
  s3Key: {
    type: String,
    default: null // For storing large files in S3
  },
  s3Bucket: {
    type: String,
    default: null
  },
  isLarge: {
    type: Boolean,
    default: false // True if content is stored in S3
  },
  language: {
    type: String,
    enum: [
      'javascript', 'jsx', 'typescript', 'tsx', 'html', 'css', 'scss', 'sass',
      'json', 'xml', 'markdown', 'yaml', 'python', 'java', 'c', 'cpp',
      'php', 'ruby', 'go', 'rust', 'shell', 'sql', 'text', 'other'
    ],
    default: 'text'
  },
  permissions: {
    read: {
      type: Boolean,
      default: true
    },
    write: {
      type: Boolean,
      default: true
    },
    execute: {
      type: Boolean,
      default: false
    }
  },
  metadata: {
    lastEditedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    encoding: {
      type: String,
      default: 'utf-8'
    },
    lineCount: {
      type: Number,
      default: 0
    },
    wordCount: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Compound indexes for better query performance
fileSchema.index({ projectId: 1, parentId: 1 });
fileSchema.index({ projectId: 1, type: 1 });
fileSchema.index({ name: 'text' });

// Pre-save middleware to set file extension and language
fileSchema.pre('save', function(next) {
  if (this.type === 'file' && this.name.includes('.')) {
    this.extension = this.name.split('.').pop().toLowerCase();
    this.language = getLanguageFromExtension(this.extension);
    this.mimeType = getMimeType(this.extension);
  }
  
  // Update metadata
  if (this.content && typeof this.content === 'string') {
    this.size = Buffer.byteLength(this.content, 'utf8');
    this.metadata.lineCount = this.content.split('\n').length;
    this.metadata.wordCount = this.content.split(/\s+/).filter(word => word.length > 0).length;
  }
  
  next();
});

// Helper function to determine language from file extension
function getLanguageFromExtension(extension) {
  const languageMap = {
    'js': 'javascript',
    'jsx': 'jsx',
    'ts': 'typescript',
    'tsx': 'tsx',
    'html': 'html',
    'htm': 'html',
    'css': 'css',
    'scss': 'scss',
    'sass': 'sass',
    'json': 'json',
    'xml': 'xml',
    'md': 'markdown',
    'markdown': 'markdown',
    'yml': 'yaml',
    'yaml': 'yaml',
    'py': 'python',
    'java': 'java',
    'c': 'c',
    'cpp': 'cpp',
    'cc': 'cpp',
    'cxx': 'cpp',
    'php': 'php',
    'rb': 'ruby',
    'go': 'go',
    'rs': 'rust',
    'sh': 'shell',
    'bash': 'shell',
    'zsh': 'shell',
    'sql': 'sql',
    'txt': 'text'
  };
  
  return languageMap[extension] || 'other';
}

// Helper function to determine MIME type
function getMimeType(extension) {
  const mimeMap = {
    'js': 'application/javascript',
    'jsx': 'text/jsx',
    'ts': 'application/typescript',
    'tsx': 'text/tsx',
    'html': 'text/html',
    'htm': 'text/html',
    'css': 'text/css',
    'scss': 'text/scss',
    'sass': 'text/sass',
    'json': 'application/json',
    'xml': 'application/xml',
    'md': 'text/markdown',
    'markdown': 'text/markdown',
    'yml': 'application/yaml',
    'yaml': 'application/yaml',
    'py': 'text/x-python',
    'java': 'text/x-java',
    'c': 'text/x-c',
    'cpp': 'text/x-c++',
    'php': 'application/x-php',
    'rb': 'application/x-ruby',
    'go': 'text/x-go',
    'rs': 'text/x-rust',
    'sh': 'application/x-sh',
    'sql': 'application/sql',
    'txt': 'text/plain'
  };
  
  return mimeMap[extension] || 'text/plain';
}

// Method to get file with content (handle S3 if needed)
fileSchema.methods.getWithContent = async function() {
  if (this.isLarge && this.s3Key) {
    // TODO: Implement S3 content retrieval
    return {
      ...this.toObject(),
      content: 'Content stored in S3 - implement retrieval'
    };
  }
  
  return this.toObject();
};

// Method to check if file path is valid
fileSchema.methods.getFullPath = async function() {
  let path = this.name;
  let currentFile = this;
  
  while (currentFile.parentId) {
    currentFile = await mongoose.model('File').findById(currentFile.parentId);
    if (currentFile) {
      path = currentFile.name + '/' + path;
    } else {
      break;
    }
  }
  
  return path;
};

// Static method to get file tree for a project
fileSchema.statics.getProjectTree = async function(projectId) {
  const files = await this.find({ projectId }).sort({ type: -1, name: 1 });
  return buildFileTree(files);
};

// Helper function to build file tree (same as in Project model)
function buildFileTree(files) {
  const fileMap = {};
  const rootFiles = [];
  
  files.forEach(file => {
    fileMap[file._id] = {
      ...file.toObject(),
      children: []
    };
  });
  
  files.forEach(file => {
    if (file.parentId && fileMap[file.parentId]) {
      fileMap[file.parentId].children.push(fileMap[file._id]);
    } else {
      rootFiles.push(fileMap[file._id]);
    }
  });
  
  return rootFiles;
}

// Method to validate file operations
fileSchema.methods.canPerformOperation = function(operation, userId) {
  const permissions = this.permissions;
  
  switch (operation) {
    case 'read':
      return permissions.read;
    case 'write':
    case 'update':
    case 'delete':
      return permissions.write;
    case 'execute':
      return permissions.execute;
    default:
      return false;
  }
};

const File = mongoose.model('File', fileSchema);

export default File;