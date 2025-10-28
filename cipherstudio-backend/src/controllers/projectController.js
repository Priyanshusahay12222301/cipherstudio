import Project from '../models/Project.js';
import File from '../models/File.js';
import { createResponse, paginate, createPaginationMeta, getProjectTemplate, asyncHandler } from '../utils/helpers.js';
import { createError, ErrorCodes, NotFoundError, AuthorizationError, ValidationError } from '../utils/errors.js';

// Create new project
export const createProject = asyncHandler(async (req, res) => {
  const { name, description, template, isPublic, language } = req.body;
  const userId = req.user.id;

  if (!name) {
    throw new ValidationError('Project name is required');
  }

  // Check if user already has a project with this name
  const existingProject = await Project.findOne({
    name: name.trim(),
    owner: userId
  });

  if (existingProject) {
    throw createError(ErrorCodes.PROJECT_NAME_TAKEN);
  }

  // Create project
  const projectData = {
    name: name.trim(),
    description: description || '',
    owner: userId,
    isPublic: isPublic || false,
    language: language || 'javascript',
    settings: {
      autoSave: true,
      livePreview: true,
      formatOnSave: false
    }
  };

  const project = new Project(projectData);
  await project.save();

  // Populate owner information
  await project.populate('owner', 'username fullName avatar');

  // Create default files based on template
  if (template) {
    const templateFiles = getProjectTemplate(template);
    await createTemplateFiles(project._id, templateFiles);
    
    // Update project with file tree
    const updatedProject = await Project.findById(project._id).populate('owner', 'username fullName avatar');
    updatedProject.fileTree = await buildFileTree(project._id);
    await updatedProject.save();
  }

  res.status(201).json(
    createResponse(true, 'Project created successfully', { project })
  );
});

// Get all projects for current user
export const getProjects = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { page = 1, limit = 10, search, sortBy = 'updatedAt', sortOrder = 'desc' } = req.query;

  const { page: pageNum, limit: limitNum, skip } = paginate(page, limit);

  // Build query
  const query = {
    $or: [
      { owner: userId },
      { 'collaborators.user': userId }
    ]
  };

  if (search) {
    query.$and = [
      query,
      {
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } }
        ]
      }
    ];
  }

  // Build sort object
  const sort = {};
  sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

  const [projects, total] = await Promise.all([
    Project.find(query)
      .populate('owner', 'username fullName avatar')
      .populate('collaborators.user', 'username fullName avatar')
      .sort(sort)
      .skip(skip)
      .limit(limitNum),
    Project.countDocuments(query)
  ]);

  const paginationMeta = createPaginationMeta(total, pageNum, limitNum);

  res.json(
    createResponse(true, 'Projects retrieved successfully', {
      projects,
      meta: paginationMeta
    })
  );
});

// Get public projects
export const getPublicProjects = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, language, sortBy = 'updatedAt', sortOrder = 'desc' } = req.query;

  const { page: pageNum, limit: limitNum, skip } = paginate(page, limit);

  // Build query for public projects
  const query = { isPublic: true };

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
  }

  if (language) {
    query.language = language;
  }

  // Build sort object
  const sort = {};
  sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

  const [projects, total] = await Promise.all([
    Project.find(query)
      .populate('owner', 'username fullName avatar')
      .select('-collaborators -settings') // Don't expose collaborators for public projects
      .sort(sort)
      .skip(skip)
      .limit(limitNum),
    Project.countDocuments(query)
  ]);

  const paginationMeta = createPaginationMeta(total, pageNum, limitNum);

  res.json(
    createResponse(true, 'Public projects retrieved successfully', {
      projects,
      meta: paginationMeta
    })
  );
});

// Get single project
export const getProject = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  const project = await Project.findById(id)
    .populate('owner', 'username fullName avatar')
    .populate('collaborators.user', 'username fullName avatar');

  if (!project) {
    throw createError(ErrorCodes.PROJECT_NOT_FOUND);
  }

  // Check access permissions
  const hasAccess = project.isPublic || 
                   project.owner._id.toString() === userId ||
                   project.collaborators.some(collab => collab.user._id.toString() === userId);

  if (!hasAccess) {
    throw createError(ErrorCodes.PROJECT_ACCESS_DENIED);
  }

  // Build file tree if not present or outdated
  if (!project.fileTree || project.fileTree.length === 0) {
    project.fileTree = await buildFileTree(project._id);
    await project.save();
  }

  res.json(
    createResponse(true, 'Project retrieved successfully', { project })
  );
});

// Update project
export const updateProject = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  const { name, description, isPublic, settings } = req.body;

  const project = await Project.findById(id);

  if (!project) {
    throw createError(ErrorCodes.PROJECT_NOT_FOUND);
  }

  // Check if user has write access (owner or editor)
  const isOwner = project.owner.toString() === userId;
  const isEditor = project.collaborators.some(
    collab => collab.user.toString() === userId && ['editor', 'admin'].includes(collab.permission)
  );

  if (!isOwner && !isEditor) {
    throw createError(ErrorCodes.PROJECT_ACCESS_DENIED);
  }

  // Check if new name conflicts with existing project
  if (name && name !== project.name) {
    const existingProject = await Project.findOne({
      name: name.trim(),
      owner: project.owner,
      _id: { $ne: id }
    });

    if (existingProject) {
      throw createError(ErrorCodes.PROJECT_NAME_TAKEN);
    }
  }

  // Update fields
  const updateData = {};
  if (name !== undefined) updateData.name = name.trim();
  if (description !== undefined) updateData.description = description;
  if (isPublic !== undefined && isOwner) updateData.isPublic = isPublic; // Only owner can change visibility
  if (settings !== undefined) {
    updateData.settings = {
      ...project.settings,
      ...settings
    };
  }

  const updatedProject = await Project.findByIdAndUpdate(
    id,
    { $set: updateData },
    { new: true, runValidators: true }
  ).populate('owner', 'username fullName avatar')
   .populate('collaborators.user', 'username fullName avatar');

  res.json(
    createResponse(true, 'Project updated successfully', { project: updatedProject })
  );
});

// Delete project
export const deleteProject = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  const project = await Project.findById(id);

  if (!project) {
    throw createError(ErrorCodes.PROJECT_NOT_FOUND);
  }

  // Only owner can delete project
  if (project.owner.toString() !== userId) {
    throw createError(ErrorCodes.PROJECT_ACCESS_DENIED);
  }

  // Delete all files associated with this project
  await File.deleteMany({ project: id });

  // Delete the project
  await Project.findByIdAndDelete(id);

  res.json(
    createResponse(true, 'Project deleted successfully')
  );
});

// Add collaborator to project
export const addCollaborator = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { userId: collaboratorId, permission = 'viewer' } = req.body;
  const currentUserId = req.user.id;

  if (!collaboratorId) {
    throw new ValidationError('User ID is required');
  }

  if (!['viewer', 'editor', 'admin'].includes(permission)) {
    throw createError(ErrorCodes.INVALID_PERMISSION_LEVEL);
  }

  const project = await Project.findById(id);

  if (!project) {
    throw createError(ErrorCodes.PROJECT_NOT_FOUND);
  }

  // Only owner or admin can add collaborators
  const isOwner = project.owner.toString() === currentUserId;
  const isAdmin = project.collaborators.some(
    collab => collab.user.toString() === currentUserId && collab.permission === 'admin'
  );

  if (!isOwner && !isAdmin) {
    throw createError(ErrorCodes.PROJECT_ACCESS_DENIED);
  }

  // Check if user is already a collaborator
  const existingCollaborator = project.collaborators.find(
    collab => collab.user.toString() === collaboratorId
  );

  if (existingCollaborator) {
    throw createError(ErrorCodes.ALREADY_COLLABORATOR);
  }

  // Cannot add owner as collaborator
  if (project.owner.toString() === collaboratorId) {
    throw createError(ErrorCodes.CANNOT_MODIFY_OWNER);
  }

  // Add collaborator
  project.collaborators.push({
    user: collaboratorId,
    permission,
    addedAt: new Date(),
    addedBy: currentUserId
  });

  await project.save();

  // Populate the new collaborator information
  await project.populate('collaborators.user', 'username fullName avatar');

  res.json(
    createResponse(true, 'Collaborator added successfully', { project })
  );
});

// Update collaborator permission
export const updateCollaborator = asyncHandler(async (req, res) => {
  const { id, collaboratorId } = req.params;
  const { permission } = req.body;
  const currentUserId = req.user.id;

  if (!['viewer', 'editor', 'admin'].includes(permission)) {
    throw createError(ErrorCodes.INVALID_PERMISSION_LEVEL);
  }

  const project = await Project.findById(id);

  if (!project) {
    throw createError(ErrorCodes.PROJECT_NOT_FOUND);
  }

  // Only owner or admin can update permissions
  const isOwner = project.owner.toString() === currentUserId;
  const isAdmin = project.collaborators.some(
    collab => collab.user.toString() === currentUserId && collab.permission === 'admin'
  );

  if (!isOwner && !isAdmin) {
    throw createError(ErrorCodes.PROJECT_ACCESS_DENIED);
  }

  // Find collaborator
  const collaborator = project.collaborators.find(
    collab => collab.user.toString() === collaboratorId
  );

  if (!collaborator) {
    throw createError(ErrorCodes.USER_NOT_FOUND, 'Collaborator not found');
  }

  // Update permission
  collaborator.permission = permission;
  await project.save();

  await project.populate('collaborators.user', 'username fullName avatar');

  res.json(
    createResponse(true, 'Collaborator updated successfully', { project })
  );
});

// Remove collaborator from project
export const removeCollaborator = asyncHandler(async (req, res) => {
  const { id, collaboratorId } = req.params;
  const currentUserId = req.user.id;

  const project = await Project.findById(id);

  if (!project) {
    throw createError(ErrorCodes.PROJECT_NOT_FOUND);
  }

  // Only owner or admin can remove collaborators (or user can remove themselves)
  const isOwner = project.owner.toString() === currentUserId;
  const isAdmin = project.collaborators.some(
    collab => collab.user.toString() === currentUserId && collab.permission === 'admin'
  );
  const isSelf = collaboratorId === currentUserId;

  if (!isOwner && !isAdmin && !isSelf) {
    throw createError(ErrorCodes.PROJECT_ACCESS_DENIED);
  }

  // Remove collaborator
  project.collaborators = project.collaborators.filter(
    collab => collab.user.toString() !== collaboratorId
  );

  await project.save();

  res.json(
    createResponse(true, 'Collaborator removed successfully')
  );
});

// Fork project
export const forkProject = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  const { name } = req.body;

  const originalProject = await Project.findById(id);

  if (!originalProject) {
    throw createError(ErrorCodes.PROJECT_NOT_FOUND);
  }

  // Check if user has access to fork (public projects or collaborators)
  const hasAccess = originalProject.isPublic ||
                   originalProject.owner.toString() === userId ||
                   originalProject.collaborators.some(collab => collab.user.toString() === userId);

  if (!hasAccess) {
    throw createError(ErrorCodes.PROJECT_ACCESS_DENIED);
  }

  // Create forked project
  const forkName = name || `${originalProject.name}-fork`;
  
  // Check if fork name already exists for this user
  const existingFork = await Project.findOne({
    name: forkName,
    owner: userId
  });

  if (existingFork) {
    throw createError(ErrorCodes.PROJECT_NAME_TAKEN);
  }

  const forkedProject = new Project({
    name: forkName,
    description: `Fork of ${originalProject.name}`,
    owner: userId,
    language: originalProject.language,
    isPublic: false, // Forks are private by default
    settings: { ...originalProject.settings },
    forkedFrom: originalProject._id
  });

  await forkedProject.save();

  // Copy all files from original project
  const originalFiles = await File.find({ project: id });
  
  const filePromises = originalFiles.map(file => {
    const newFile = new File({
      name: file.name,
      path: file.path,
      content: file.content,
      language: file.language,
      size: file.size,
      project: forkedProject._id,
      type: file.type
    });
    return newFile.save();
  });

  await Promise.all(filePromises);

  // Update file tree
  forkedProject.fileTree = await buildFileTree(forkedProject._id);
  await forkedProject.save();

  await forkedProject.populate('owner', 'username fullName avatar');

  res.status(201).json(
    createResponse(true, 'Project forked successfully', { project: forkedProject })
  );
});

// Helper function to create template files
async function createTemplateFiles(projectId, templateFiles) {
  const filePromises = templateFiles.map(async (fileData) => {
    if (fileData.type === 'file') {
      const file = new File({
        name: fileData.name,
        path: fileData.name,
        content: fileData.content || '',
        project: projectId,
        type: 'file',
        language: detectLanguageFromExtension(fileData.name),
        size: Buffer.byteLength(fileData.content || '', 'utf8')
      });
      return file.save();
    } else if (fileData.type === 'folder' && fileData.children) {
      // Create folder structure recursively
      return Promise.all(
        fileData.children.map(child =>
          createTemplateFiles(projectId, [{
            ...child,
            path: `${fileData.name}/${child.name}`
          }])
        )
      );
    }
  });

  return Promise.all(filePromises);
}

// Helper function to build file tree
async function buildFileTree(projectId) {
  const files = await File.find({ project: projectId }).sort({ path: 1 });
  
  const tree = [];
  const pathMap = {};

  files.forEach(file => {
    const parts = file.path.split('/').filter(Boolean);
    let current = tree;
    let currentPath = '';

    parts.forEach((part, index) => {
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      
      if (index === parts.length - 1) {
        // It's a file
        current.push({
          id: file._id,
          name: part,
          type: 'file',
          path: file.path,
          language: file.language,
          size: file.size
        });
      } else {
        // It's a folder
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
    'yaml': 'yaml'
  };

  return languageMap[extension] || 'text';
}

export default {
  createProject,
  getProjects,
  getPublicProjects,
  getProject,
  updateProject,
  deleteProject,
  addCollaborator,
  updateCollaborator,
  removeCollaborator,
  forkProject
};