import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Project name is required'],
    trim: true,
    minlength: [1, 'Project name cannot be empty'],
    maxlength: [100, 'Project name cannot exceed 100 characters']
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters'],
    default: ''
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
    index: true
  },
  template: {
    type: String,
    enum: ['react', 'vanilla-js', 'html-css', 'node', 'custom'],
    default: 'react'
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: 20
  }],
  lastModified: {
    type: Date,
    default: Date.now
  },
  size: {
    type: Number,
    default: 0 // Size in bytes
  },
  settings: {
    theme: {
      type: String,
      enum: ['light', 'dark'],
      default: 'light'
    },
    autoSave: {
      type: Boolean,
      default: true
    },
    livePreview: {
      type: Boolean,
      default: true
    }
  },
  collaborators: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['read', 'write', 'admin'],
      default: 'read'
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  stats: {
    views: {
      type: Number,
      default: 0
    },
    forks: {
      type: Number,
      default: 0
    },
    stars: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Indexes for better query performance
projectSchema.index({ userId: 1, createdAt: -1 });
projectSchema.index({ name: 'text', description: 'text' });
projectSchema.index({ tags: 1 });
projectSchema.index({ isPublic: 1 });

// Update lastModified on save
projectSchema.pre('save', function(next) {
  if (this.isModified() && !this.isModified('lastModified')) {
    this.lastModified = new Date();
  }
  next();
});

// Virtual for file count
projectSchema.virtual('fileCount', {
  ref: 'File',
  localField: '_id',
  foreignField: 'projectId',
  count: true
});

// Method to check if user can access project
projectSchema.methods.canAccess = function(userId, requiredPermission = 'read') {
  // Owner has full access
  if (this.userId.toString() === userId.toString()) {
    return true;
  }
  
  // Check if project is public for read access
  if (this.isPublic && requiredPermission === 'read') {
    return true;
  }
  
  // Check collaborators
  const collaborator = this.collaborators.find(
    collab => collab.userId.toString() === userId.toString()
  );
  
  if (!collaborator) return false;
  
  const permissions = {
    'read': ['read', 'write', 'admin'],
    'write': ['write', 'admin'],
    'admin': ['admin']
  };
  
  return permissions[requiredPermission].includes(collaborator.role);
};

// Method to get project with file tree
projectSchema.methods.getWithFiles = async function() {
  await this.populate('userId', 'username email avatar');
  
  const File = mongoose.model('File');
  const files = await File.find({ projectId: this._id }).sort({ type: -1, name: 1 });
  
  return {
    ...this.toObject(),
    files: buildFileTree(files)
  };
};

// Helper function to build file tree structure
function buildFileTree(files) {
  const fileMap = {};
  const rootFiles = [];
  
  // Create file map
  files.forEach(file => {
    fileMap[file._id] = {
      ...file.toObject(),
      children: []
    };
  });
  
  // Build tree structure
  files.forEach(file => {
    if (file.parentId && fileMap[file.parentId]) {
      fileMap[file.parentId].children.push(fileMap[file._id]);
    } else {
      rootFiles.push(fileMap[file._id]);
    }
  });
  
  return rootFiles;
}

const Project = mongoose.model('Project', projectSchema);

export default Project;