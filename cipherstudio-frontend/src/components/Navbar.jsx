import React, { useState } from 'react';
import './Navbar.css';

const Navbar = ({ onSave, onLoad, onNewProject, theme, toggleTheme }) => {
  const [showMenu, setShowMenu] = useState(false);
  const [projectName, setProjectName] = useState('My CipherStudio Project');

  const handleSaveProject = () => {
    if (onSave) {
      onSave(projectName);
    }
    setShowMenu(false);
  };

  const handleLoadProject = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (event) => {
      const file = event.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const projectData = JSON.parse(e.target.result);
            if (onLoad) {
              onLoad(projectData);
            }
          } catch (error) {
            alert('Invalid project file format');
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
    setShowMenu(false);
  };

  const handleNewProject = () => {
    if (window.confirm('Are you sure you want to create a new project? Unsaved changes will be lost.')) {
      if (onNewProject) {
        onNewProject();
      }
      setProjectName('New CipherStudio Project');
    }
    setShowMenu(false);
  };

  return (
    <nav className={`navbar ${theme}`}>
      <div className="navbar-left">
        <div className="logo">
          <span className="logo-icon">⚡</span>
          <span className="logo-text">CipherStudio</span>
        </div>
        
        <div className="navbar-menu">
          <div className="menu-item" onClick={() => setShowMenu(!showMenu)}>
            <span>File</span>
            {showMenu && (
              <div className="dropdown-menu">
                <div className="dropdown-item" onClick={handleNewProject}>
                  📄 New Project
                </div>
                <div className="dropdown-item" onClick={handleLoadProject}>
                  📂 Open Project
                </div>
                <div className="dropdown-item" onClick={handleSaveProject}>
                  💾 Save Project
                </div>
                <hr className="dropdown-divider" />
                <div className="dropdown-item">
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="Project Name"
                    className="project-name-input"
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              </div>
            )}
          </div>
          
          <div className="menu-item">
            <span>View</span>
          </div>
          
          <div className="menu-item">
            <span>Help</span>
          </div>
        </div>
      </div>

      <div className="navbar-center">
        <div className="project-info">
          <span className="project-name">{projectName}</span>
          <span className="project-status">● Unsaved</span>
        </div>
      </div>

      <div className="navbar-right">
        <div className="navbar-controls">
          <button 
            className="control-btn save-btn"
            onClick={handleSaveProject}
            title="Save Project (Ctrl+S)"
          >
            💾
          </button>
          
          <button 
            className="control-btn theme-btn"
            onClick={toggleTheme}
            title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
          
          <div className="user-info">
            <span className="username">Student</span>
            <div className="avatar">👤</div>
          </div>
        </div>
      </div>

      {/* Click outside to close menu */}
      {showMenu && (
        <div 
          className="menu-overlay" 
          onClick={() => setShowMenu(false)}
        />
      )}
    </nav>
  );
};

export default Navbar;