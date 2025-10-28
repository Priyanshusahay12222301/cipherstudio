import React, { useState } from 'react';
import './FileExplorer.css';

const FileExplorer = ({ files, setFiles, onFileSelect, selectedFile }) => {
  const [expandedFolders, setExpandedFolders] = useState(new Set(['src']));

  const defaultFiles = [
    {
      name: 'src',
      type: 'folder',
      children: [
        { name: 'App.js', type: 'file', content: `export default function App() {\n  return (\n    <div>\n      <h1>Hello CipherStudio!</h1>\n      <p>Welcome to your React IDE!</p>\n    </div>\n  );\n}` },
        { name: 'index.js', type: 'file', content: `import React from 'react';\nimport ReactDOM from 'react-dom/client';\nimport App from './App';\n\nconst root = ReactDOM.createRoot(document.getElementById('root'));\nroot.render(<App />);` }
      ]
    },
    { name: 'package.json', type: 'file', content: `{\n  "name": "cipher-studio-project",\n  "version": "1.0.0",\n  "dependencies": {\n    "react": "^18.0.0",\n    "react-dom": "^18.0.0"\n  }\n}` }
  ];

  // Initialize files if empty
  React.useEffect(() => {
    if (!files || files.length === 0) {
      setFiles(defaultFiles);
    }
  }, [files, setFiles]);

  const toggleFolder = (folderName) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(folderName)) {
      newExpanded.delete(folderName);
    } else {
      newExpanded.add(folderName);
    }
    setExpandedFolders(newExpanded);
  };

  const addFile = (parentPath = '') => {
    const fileName = prompt('Enter file name (e.g., Component.js):');
    if (!fileName) return;

    const newFile = {
      name: fileName,
      type: 'file',
      content: fileName.endsWith('.js') || fileName.endsWith('.jsx') ? 
        `// New React component\nexport default function ${fileName.replace(/\.(js|jsx)$/, '')}() {\n  return <div>Hello from ${fileName}!</div>;\n}` :
        `// ${fileName}\n`
    };

    const updatedFiles = [...(files || defaultFiles)];
    if (parentPath) {
      // Add to specific folder (implementation for nested structure)
      addToFolder(updatedFiles, parentPath, newFile);
    } else {
      // Add to root
      updatedFiles.push(newFile);
    }
    setFiles(updatedFiles);
  };

  const addFolder = () => {
    const folderName = prompt('Enter folder name:');
    if (!folderName) return;

    const newFolder = {
      name: folderName,
      type: 'folder',
      children: []
    };

    setFiles([...(files || defaultFiles), newFolder]);
  };

  const addToFolder = (items, path, newItem) => {
    // Simple implementation for adding to src folder
    const srcFolder = items.find(item => item.name === 'src' && item.type === 'folder');
    if (srcFolder) {
      srcFolder.children.push(newItem);
    }
  };

  const deleteItem = (itemName) => {
    if (window.confirm(`Are you sure you want to delete ${itemName}?`)) {
      const updatedFiles = (files || defaultFiles).filter(item => item.name !== itemName);
      setFiles(updatedFiles);
    }
  };

  const renderFileTree = (items, level = 0) => {
    if (!items) return null;

    return items.map((item, index) => (
      <div key={index} className={`file-item level-${level}`}>
        {item.type === 'folder' ? (
          <div>
            <div 
              className="folder-item" 
              onClick={() => toggleFolder(item.name)}
            >
              <span className="folder-icon">
                {expandedFolders.has(item.name) ? '📂' : '📁'}
              </span>
              <span className="item-name">{item.name}</span>
              <button 
                className="delete-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteItem(item.name);
                }}
              >
                ×
              </button>
            </div>
            {expandedFolders.has(item.name) && item.children && (
              <div className="folder-contents">
                {renderFileTree(item.children, level + 1)}
              </div>
            )}
          </div>
        ) : (
          <div 
            className={`file-item-content ${selectedFile === item.name ? 'selected' : ''}`}
            onClick={() => onFileSelect(item)}
          >
            <span className="file-icon">📄</span>
            <span className="item-name">{item.name}</span>
            <button 
              className="delete-btn"
              onClick={(e) => {
                e.stopPropagation();
                deleteItem(item.name);
              }}
            >
              ×
            </button>
          </div>
        )}
      </div>
    ));
  };

  return (
    <div className="file-explorer">
      <div className="file-explorer-header">
        <h3>📁 Explorer</h3>
        <div className="file-actions">
          <button onClick={addFile} className="action-btn" title="New File">
            📄+
          </button>
          <button onClick={addFolder} className="action-btn" title="New Folder">
            📁+
          </button>
        </div>
      </div>
      <div className="file-tree">
        {renderFileTree(files || defaultFiles)}
      </div>
    </div>
  );
};

export default FileExplorer;