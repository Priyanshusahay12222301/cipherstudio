// localStorage utility functions for CipherStudio

const STORAGE_KEYS = {
  PROJECTS: 'cipherStudio_projects',
  CURRENT_PROJECT: 'cipherStudio_currentProject',
  USER_SETTINGS: 'cipherStudio_userSettings',
  THEME: 'cipherStudioTheme',
  USER: 'cipherStudioUser'
};

// Generate unique ID for projects
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// Project management functions
export const saveProject = (projectData, projectId = null) => {
  try {
    const projects = getStoredProjects();
    const id = projectId || generateId();
    
    const project = {
      id,
      ...projectData,
      lastModified: new Date().toISOString(),
      createdAt: projectId ? projects[projectId]?.createdAt : new Date().toISOString()
    };

    projects[id] = project;
    localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
    
    // Also save as current project
    localStorage.setItem(STORAGE_KEYS.CURRENT_PROJECT, id);
    
    return id;
  } catch (error) {
    console.error('Error saving project to localStorage:', error);
    throw new Error('Failed to save project locally');
  }
};

export const loadProject = (projectId) => {
  try {
    const projects = getStoredProjects();
    const project = projects[projectId];
    
    if (project) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_PROJECT, projectId);
      return project;
    }
    
    return null;
  } catch (error) {
    console.error('Error loading project from localStorage:', error);
    return null;
  }
};

export const getAllProjects = () => {
  try {
    const projects = getStoredProjects();
    return Object.values(projects).sort((a, b) => 
      new Date(b.lastModified) - new Date(a.lastModified)
    );
  } catch (error) {
    console.error('Error getting all projects:', error);
    return [];
  }
};

export const deleteProject = (projectId) => {
  try {
    const projects = getStoredProjects();
    delete projects[projectId];
    localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
    
    // Clear current project if it was deleted
    const currentProjectId = localStorage.getItem(STORAGE_KEYS.CURRENT_PROJECT);
    if (currentProjectId === projectId) {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_PROJECT);
    }
    
    return true;
  } catch (error) {
    console.error('Error deleting project:', error);
    return false;
  }
};

export const getCurrentProject = () => {
  try {
    const currentProjectId = localStorage.getItem(STORAGE_KEYS.CURRENT_PROJECT);
    if (currentProjectId) {
      return loadProject(currentProjectId);
    }
    return null;
  } catch (error) {
    console.error('Error getting current project:', error);
    return null;
  }
};

// Helper function to get stored projects
const getStoredProjects = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.PROJECTS);
    return stored ? JSON.parse(stored) : {};
  } catch (error) {
    console.error('Error parsing stored projects:', error);
    return {};
  }
};

// User settings management
export const saveUserSettings = (settings) => {
  try {
    const currentSettings = getUserSettings();
    const updatedSettings = { ...currentSettings, ...settings };
    localStorage.setItem(STORAGE_KEYS.USER_SETTINGS, JSON.stringify(updatedSettings));
    return updatedSettings;
  } catch (error) {
    console.error('Error saving user settings:', error);
    throw new Error('Failed to save settings');
  }
};

export const getUserSettings = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.USER_SETTINGS);
    return stored ? JSON.parse(stored) : {
      theme: 'light',
      fontSize: 14,
      autoSave: true,
      showLineNumbers: true,
      wordWrap: true
    };
  } catch (error) {
    console.error('Error getting user settings:', error);
    return {
      theme: 'light',
      fontSize: 14,
      autoSave: true,
      showLineNumbers: true,
      wordWrap: true
    };
  }
};

// Theme management
export const saveTheme = (theme) => {
  try {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
    document.body.className = theme;
    return true;
  } catch (error) {
    console.error('Error saving theme:', error);
    return false;
  }
};

export const getTheme = () => {
  try {
    return localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
  } catch (error) {
    console.error('Error getting theme:', error);
    return 'light';
  }
};

// User management
export const saveUser = (userData) => {
  try {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userData));
    return true;
  } catch (error) {
    console.error('Error saving user data:', error);
    return false;
  }
};

export const getUser = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.USER);
    return stored ? JSON.parse(stored) : null;
  } catch (error) {
    console.error('Error getting user data:', error);
    return null;
  }
};

export const clearUser = () => {
  try {
    localStorage.removeItem(STORAGE_KEYS.USER);
    return true;
  } catch (error) {
    console.error('Error clearing user data:', error);
    return false;
  }
};

// Export/Import functionality
export const exportProject = (projectId) => {
  try {
    const project = loadProject(projectId);
    if (!project) {
      throw new Error('Project not found');
    }
    
    const dataStr = JSON.stringify(project, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `${project.name?.replace(/\s+/g, '_') || 'cipherstudio_project'}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    URL.revokeObjectURL(url);
    return true;
  } catch (error) {
    console.error('Error exporting project:', error);
    return false;
  }
};

export const importProject = (file) => {
  return new Promise((resolve, reject) => {
    try {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const projectData = JSON.parse(event.target.result);
          const projectId = saveProject(projectData);
          resolve({ projectId, project: projectData });
        } catch (parseError) {
          reject(new Error('Invalid project file format'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    } catch (error) {
      reject(error);
    }
  });
};

// Clear all data (for logout or reset)
export const clearAllData = () => {
  try {
    Object.values(STORAGE_KEYS).forEach(key => {
      localStorage.removeItem(key);
    });
    return true;
  } catch (error) {
    console.error('Error clearing all data:', error);
    return false;
  }
};

// Get storage usage information
export const getStorageInfo = () => {
  try {
    const projects = getAllProjects();
    const projectCount = projects.length;
    
    // Calculate approximate storage usage
    let totalSize = 0;
    Object.values(STORAGE_KEYS).forEach(key => {
      const item = localStorage.getItem(key);
      if (item) {
        totalSize += new Blob([item]).size;
      }
    });
    
    return {
      projectCount,
      totalSizeBytes: totalSize,
      totalSizeKB: Math.round(totalSize / 1024),
      lastProject: projects[0] || null
    };
  } catch (error) {
    console.error('Error getting storage info:', error);
    return {
      projectCount: 0,
      totalSizeBytes: 0,
      totalSizeKB: 0,
      lastProject: null
    };
  }
};