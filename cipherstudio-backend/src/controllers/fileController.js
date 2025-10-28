import File from '../models/File.js';
import Project from '../models/Project.js';
import { createResponse, sanitizeFilename, getFileExtension, isAllowedFileType, formatFileSize, asyncHandler } from '../utils/helpers.js';
import { createError, ErrorCodes, NotFoundError, AuthorizationError, ValidationError } from '../utils/errors.js';
import path from 'path';

// Create new file
export const createFile = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const { name, path: filePath, content = '', type = 'file' } = req.body;
  const userId = req.user.id;

  if (!name) {
    throw new ValidationError('File name is required');
  }

  // Validate file name
  const sanitizedName = sanitizeFilename(name);
  if (!sanitizedName) {
    throw new ValidationError('Invalid file name');
  }

  // Check file type is allowed
  if (type === 'file' && !isAllowedFileType(sanitizedName)) {
    throw createError(ErrorCodes.INVALID_FILE_TYPE);
  }

  // Check project exists and user has access
  const project = await Project.findById(projectId);
  if (!project) {
    throw createError(ErrorCodes.PROJECT_NOT_FOUND);
  }

  // Check if user has write access
  const hasWriteAccess = await checkWriteAccess(project, userId);
  if (!hasWriteAccess) {
    throw createError(ErrorCodes.PROJECT_ACCESS_DENIED);
  }

  // Build full file path
  const fullPath = filePath ? `${filePath}/${sanitizedName}` : sanitizedName;

  // Check if file already exists
  const existingFile = await File.findOne({
    project: projectId,
    path: fullPath
  });

  if (existingFile) {
    throw createError(ErrorCodes.FILE_ALREADY_EXISTS);
  }

  // Create file
  const fileData = {
    name: sanitizedName,
    path: fullPath,
    content: content || '',
    project: projectId,
    type,
    language: type === 'file' ? detectLanguageFromExtension(sanitizedName) : undefined,
    size: Buffer.byteLength(content || '', 'utf8')
  };

  const file = new File(fileData);
  await file.save();

  // Update project's file tree
  await updateProjectFileTree(projectId);

  res.status(201).json(
    createResponse(true, `${type === 'file' ? 'File' : 'Folder'} created successfully`, { file })
  );
});

// Get file content
export const getFile = asyncHandler(async (req, res) => {
  const { projectId, fileId } = req.params;
  const userId = req.user.id;

  // Check project access
  const project = await Project.findById(projectId);
  if (!project) {
    throw createError(ErrorCodes.PROJECT_NOT_FOUND);
  }

  const hasReadAccess = await checkReadAccess(project, userId);
  if (!hasReadAccess) {
    throw createError(ErrorCodes.PROJECT_ACCESS_DENIED);
  }

  // Get file
  const file = await File.findOne({
    _id: fileId,
    project: projectId
  });

  if (!file) {
    throw createError(ErrorCodes.FILE_NOT_FOUND);
  }

  res.json(
    createResponse(true, 'File retrieved successfully', { file })
  );
});

// Update file content
export const updateFile = asyncHandler(async (req, res) => {
  const { projectId, fileId } = req.params;
  const { content, name } = req.body;
  const userId = req.user.id;

  // Check project access
  const project = await Project.findById(projectId);
  if (!project) {
    throw createError(ErrorCodes.PROJECT_NOT_FOUND);
  }

  const hasWriteAccess = await checkWriteAccess(project, userId);
  if (!hasWriteAccess) {
    throw createError(ErrorCodes.PROJECT_ACCESS_DENIED);
  }

  // Get file
  const file = await File.findOne({
    _id: fileId,
    project: projectId
  });

  if (!file) {
    throw createError(ErrorCodes.FILE_NOT_FOUND);
  }

  // Update file
  const updateData = {};
  
  if (content !== undefined) {
    updateData.content = content;
    updateData.size = Buffer.byteLength(content, 'utf8');
  }
  
  if (name !== undefined) {
    const sanitizedName = sanitizeFilename(name);
    if (!sanitizedName) {
      throw new ValidationError('Invalid file name');
    }
    
    // Check if new name conflicts
    const newPath = file.path.replace(file.name, sanitizedName);
    const existingFile = await File.findOne({
      project: projectId,
      path: newPath,
      _id: { $ne: fileId }
    });
    
    if (existingFile) {
      throw createError(ErrorCodes.FILE_ALREADY_EXISTS);
    }
    
    updateData.name = sanitizedName;
    updateData.path = newPath;
    updateData.language = detectLanguageFromExtension(sanitizedName);
  }

  const updatedFile = await File.findByIdAndUpdate(
    fileId,
    { $set: updateData },
    { new: true, runValidators: true }
  );

  // Update project's file tree if name changed
  if (name !== undefined) {
    await updateProjectFileTree(projectId);
  }

  res.json(
    createResponse(true, 'File updated successfully', { file: updatedFile })
  );
});

// Delete file
export const deleteFile = asyncHandler(async (req, res) => {
  const { projectId, fileId } = req.params;
  const userId = req.user.id;

  // Check project access
  const project = await Project.findById(projectId);
  if (!project) {
    throw createError(ErrorCodes.PROJECT_NOT_FOUND);
  }

  const hasWriteAccess = await checkWriteAccess(project, userId);
  if (!hasWriteAccess) {
    throw createError(ErrorCodes.PROJECT_ACCESS_DENIED);
  }

  // Get file
  const file = await File.findOne({
    _id: fileId,
    project: projectId
  });

  if (!file) {
    throw createError(ErrorCodes.FILE_NOT_FOUND);
  }

  // If it's a folder, delete all files inside it
  if (file.type === 'folder') {
    await File.deleteMany({
      project: projectId,
      path: { $regex: `^${file.path}/` }
    });
  }

  // Delete the file/folder
  await File.findByIdAndDelete(fileId);

  // Update project's file tree
  await updateProjectFileTree(projectId);

  res.json(
    createResponse(true, `${file.type === 'file' ? 'File' : 'Folder'} deleted successfully`)
  );
});

// Get project files (file tree)
export const getProjectFiles = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const userId = req.user.id;

  // Check project access
  const project = await Project.findById(projectId);
  if (!project) {
    throw createError(ErrorCodes.PROJECT_NOT_FOUND);
  }

  const hasReadAccess = await checkReadAccess(project, userId);
  if (!hasReadAccess) {
    throw createError(ErrorCodes.PROJECT_ACCESS_DENIED);
  }

  // Get all files for the project
  const files = await File.find({ project: projectId }).sort({ path: 1 });

  // Build file tree structure
  const fileTree = buildFileTree(files);

  res.json(
    createResponse(true, 'Project files retrieved successfully', { 
      files: files,
      fileTree 
    })
  );
});

// Move file/folder
export const moveFile = asyncHandler(async (req, res) => {
  const { projectId, fileId } = req.params;
  const { newPath, newName } = req.body;
  const userId = req.user.id;

  if (!newPath) {
    throw new ValidationError('New path is required');
  }

  // Check project access
  const project = await Project.findById(projectId);
  if (!project) {
    throw createError(ErrorCodes.PROJECT_NOT_FOUND);
  }

  const hasWriteAccess = await checkWriteAccess(project, userId);
  if (!hasWriteAccess) {
    throw createError(ErrorCodes.PROJECT_ACCESS_DENIED);
  }

  // Get file
  const file = await File.findOne({
    _id: fileId,
    project: projectId
  });

  if (!file) {
    throw createError(ErrorCodes.FILE_NOT_FOUND);
  }

  const fileName = newName ? sanitizeFilename(newName) : file.name;
  const fullNewPath = newPath === '/' ? fileName : `${newPath}/${fileName}`;

  // Check if destination already exists
  const existingFile = await File.findOne({
    project: projectId,
    path: fullNewPath,
    _id: { $ne: fileId }
  });

  if (existingFile) {
    throw createError(ErrorCodes.FILE_ALREADY_EXISTS);
  }

  // If it's a folder, update all child files
  if (file.type === 'folder') {
    const childFiles = await File.find({
      project: projectId,
      path: { $regex: `^${file.path}/` }
    });

    const movePromises = childFiles.map(childFile => {
      const relativePath = childFile.path.substring(file.path.length + 1);
      const newChildPath = `${fullNewPath}/${relativePath}`;
      
      return File.findByIdAndUpdate(childFile._id, {
        path: newChildPath
      });
    });

    await Promise.all(movePromises);
  }

  // Update the file/folder itself
  const updatedFile = await File.findByIdAndUpdate(
    fileId,
    { 
      $set: { 
        path: fullNewPath,
        name: fileName,
        ...(file.type === 'file' && newName && { language: detectLanguageFromExtension(fileName) })
      }
    },
    { new: true, runValidators: true }
  );

  // Update project's file tree
  await updateProjectFileTree(projectId);

  res.json(
    createResponse(true, `${file.type === 'file' ? 'File' : 'Folder'} moved successfully`, { file: updatedFile })
  );
});

// Copy file/folder
export const copyFile = asyncHandler(async (req, res) => {
  const { projectId, fileId } = req.params;
  const { newPath, newName } = req.body;
  const userId = req.user.id;

  if (!newPath) {
    throw new ValidationError('New path is required');
  }

  // Check project access
  const project = await Project.findById(projectId);
  if (!project) {
    throw createError(ErrorCodes.PROJECT_NOT_FOUND);
  }

  const hasWriteAccess = await checkWriteAccess(project, userId);
  if (!hasWriteAccess) {
    throw createError(ErrorCodes.PROJECT_ACCESS_DENIED);
  }

  // Get file
  const file = await File.findOne({
    _id: fileId,
    project: projectId
  });

  if (!file) {
    throw createError(ErrorCodes.FILE_NOT_FOUND);
  }

  const fileName = newName ? sanitizeFilename(newName) : `${file.name}-copy`;
  const fullNewPath = newPath === '/' ? fileName : `${newPath}/${fileName}`;

  // Check if destination already exists
  const existingFile = await File.findOne({
    project: projectId,
    path: fullNewPath
  });

  if (existingFile) {
    throw createError(ErrorCodes.FILE_ALREADY_EXISTS);
  }

  // Copy the file/folder
  const newFileData = {
    name: fileName,
    path: fullNewPath,
    content: file.content,
    project: projectId,
    type: file.type,
    language: file.language,
    size: file.size
  };

  const newFile = new File(newFileData);
  await newFile.save();

  // If it's a folder, copy all child files
  if (file.type === 'folder') {
    const childFiles = await File.find({
      project: projectId,
      path: { $regex: `^${file.path}/` }
    });

    const copyPromises = childFiles.map(childFile => {
      const relativePath = childFile.path.substring(file.path.length + 1);
      const newChildPath = `${fullNewPath}/${relativePath}`;
      
      const childData = {
        name: childFile.name,
        path: newChildPath,
        content: childFile.content,
        project: projectId,
        type: childFile.type,
        language: childFile.language,
        size: childFile.size
      };

      const newChildFile = new File(childData);
      return newChildFile.save();
    });

    await Promise.all(copyPromises);
  }

  // Update project's file tree
  await updateProjectFileTree(projectId);

  res.status(201).json(
    createResponse(true, `${file.type === 'file' ? 'File' : 'Folder'} copied successfully`, { file: newFile })
  );
});

// Search files
export const searchFiles = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const { query, type } = req.query;
  const userId = req.user.id;

  if (!query) {
    throw new ValidationError('Search query is required');
  }

  // Check project access
  const project = await Project.findById(projectId);
  if (!project) {
    throw createError(ErrorCodes.PROJECT_NOT_FOUND);
  }

  const hasReadAccess = await checkReadAccess(project, userId);
  if (!hasReadAccess) {
    throw createError(ErrorCodes.PROJECT_ACCESS_DENIED);
  }

  // Build search criteria
  const searchCriteria = {
    project: projectId,
    $or: [
      { name: { $regex: query, $options: 'i' } },
      { content: { $regex: query, $options: 'i' } }
    ]
  };

  if (type && ['file', 'folder'].includes(type)) {
    searchCriteria.type = type;
  }

  const files = await File.find(searchCriteria)
    .sort({ name: 1 })
    .limit(100); // Limit results to prevent overwhelming response

  res.json(
    createResponse(true, 'File search completed', { files })
  );
});

// Helper function to check read access
async function checkReadAccess(project, userId) {
  return project.isPublic ||
         project.owner.toString() === userId ||
         project.collaborators.some(collab => collab.user.toString() === userId);
}

// Helper function to check write access
async function checkWriteAccess(project, userId) {
  const isOwner = project.owner.toString() === userId;
  const hasWritePermission = project.collaborators.some(
    collab => collab.user.toString() === userId && ['editor', 'admin'].includes(collab.permission)
  );
  
  return isOwner || hasWritePermission;
}

// Helper function to update project file tree
async function updateProjectFileTree(projectId) {
  const files = await File.find({ project: projectId }).sort({ path: 1 });
  const fileTree = buildFileTree(files);
  
  await Project.findByIdAndUpdate(projectId, {
    $set: { fileTree }
  });
}

// Helper function to build file tree structure
function buildFileTree(files) {
  const tree = [];
  const pathMap = {};

  files.forEach(file => {
    const parts = file.path.split('/').filter(Boolean);
    let current = tree;
    let currentPath = '';

    parts.forEach((part, index) => {
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      
      if (index === parts.length - 1) {
        // It's the final item (file or folder)
        current.push({
          id: file._id,
          name: part,
          type: file.type,
          path: file.path,
          language: file.language,
          size: file.size,
          ...(file.type === 'folder' && { children: [] })
        });
      } else {
        // It's an intermediate folder
        let folder = current.find(item => item.name === part && item.type === 'folder');
        if (!folder) {
          folder = {
            name: part,
            type: 'folder',
            path: currentPath,
            children: []
          };
          current.push(folder);
        }
        current = folder.children;
      }
    });
  });

  return tree;
}

// Helper function to detect language from file extension
function detectLanguageFromExtension(filename) {
  const extension = filename.split('.').pop()?.toLowerCase();
  
  const languageMap = {
    'js': 'javascript',
    'jsx': 'javascript',
    'ts': 'typescript',
    'tsx': 'typescript',
    'html': 'html',
    'htm': 'html',
    'css': 'css',
    'scss': 'scss',
    'sass': 'sass',
    'json': 'json',
    'xml': 'xml',
    'md': 'markdown',
    'markdown': 'markdown',
    'py': 'python',
    'java': 'java',
    'c': 'c',
    'cpp': 'cpp',
    'php': 'php',
    'rb': 'ruby',
    'go': 'go',
    'rs': 'rust',
    'sh': 'shell',
    'sql': 'sql',
    'yml': 'yaml',
    'yaml': 'yaml',
    'txt': 'text'
  };

  return languageMap[extension] || 'text';
}

export default {
  createFile,
  getFile,
  updateFile,
  deleteFile,
  getProjectFiles,
  moveFile,
  copyFile,
  searchFiles
};