import React, { useState, useEffect } from 'react';
import FileExplorer from '../components/FileExplorer';
import CodeEditor from '../components/CodeEditor';
import PreviewPane from '../components/PreviewPane';
import Navbar from '../components/Navbar';
import { saveProject, loadProject } from '../utils/localStorage';
import './IDE.css';

const IDE = () => {
  const [files, setFiles] = useState([]);
  const [currentFile, setCurrentFile] = useState(null);
  const [theme, setTheme] = useState('light');
  const [projectId, setProjectId] = useState(null);

  // Load theme from localStorage on mount
  useEffect(() => {
    const savedTheme = localStorage.getItem('cipherStudioTheme') || 'light';
    setTheme(savedTheme);
    document.body.className = savedTheme;
    
    // Try to load the last project
    const lastProjectId = localStorage.getItem('lastProjectId');
    if (lastProjectId) {
      const project = loadProject(lastProjectId);
      if (project) {
        setFiles(project.files || []);
        setProjectId(lastProjectId);
      }
    }
  }, []);

  const handleFileSelect = (file) => {
    setCurrentFile(file);
  };

  const handleCodeChange = (fileName, newCode) => {
    // Update the file content in our files state
    const updateFileContent = (fileList) => {
      return fileList.map(item => {
        if (item.name === fileName && item.type === 'file') {
          return { ...item, content: newCode };
        } else if (item.type === 'folder' && item.children) {
          return { 
            ...item, 
            children: updateFileContent(item.children)
          };
        }
        return item;
      });
    };

    setFiles(updateFileContent(files));
    
    // Update current file if it's the one being edited
    if (currentFile && currentFile.name === fileName) {
      setCurrentFile({ ...currentFile, content: newCode });
    }
  };

  const handleSaveProject = (projectName) => {
    try {
      const project = {
        name: projectName || 'CipherStudio Project',
        files: files,
        lastModified: new Date().toISOString(),
        currentFile: currentFile?.name
      };
      
      const savedProjectId = saveProject(project, projectId);
      setProjectId(savedProjectId);
      localStorage.setItem('lastProjectId', savedProjectId);
      
      // Also save as downloadable file
      const dataStr = JSON.stringify(project, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${project.name.replace(/\s+/g, '_')}.json`;
      link.click();
      
      alert('Project saved successfully!');
    } catch (error) {
      alert('Error saving project: ' + error.message);
    }
  };

  const handleLoadProject = (projectData) => {
    try {
      if (projectData.files) {
        setFiles(projectData.files);
        
        // Try to restore the last opened file
        if (projectData.currentFile) {
          const findFile = (fileList, fileName) => {
            for (const file of fileList) {
              if (file.name === fileName && file.type === 'file') {
                return file;
              } else if (file.type === 'folder' && file.children) {
                const found = findFile(file.children, fileName);
                if (found) return found;
              }
            }
            return null;
          };
          
          const file = findFile(projectData.files, projectData.currentFile);
          if (file) {
            setCurrentFile(file);
          }
        }
        
        alert('Project loaded successfully!');
      }
    } catch (error) {
      alert('Error loading project: ' + error.message);
    }
  };

  const handleNewProject = () => {
    setFiles([]);
    setCurrentFile(null);
    setProjectId(null);
    localStorage.removeItem('lastProjectId');
  };

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('cipherStudioTheme', newTheme);
    document.body.className = newTheme;
  };

  return (
    <div className={`ide-container ${theme}`}>
      <Navbar 
        onSave={handleSaveProject}
        onLoad={handleLoadProject}
        onNewProject={handleNewProject}
        theme={theme}
        toggleTheme={toggleTheme}
      />
      
      <div className="ide-main">
        <div className="ide-sidebar">
          <FileExplorer 
            files={files}
            setFiles={setFiles}
            onFileSelect={handleFileSelect}
            selectedFile={currentFile?.name}
          />
        </div>
        
        <div className="ide-editor">
          <CodeEditor 
            currentFile={currentFile}
            files={files}
            onCodeChange={handleCodeChange}
          />
        </div>
        
        <div className="ide-preview">
          <PreviewPane files={files} />
        </div>
      </div>
    </div>
  );
};

export default IDE;