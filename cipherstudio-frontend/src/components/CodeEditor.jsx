import React, { useState, useEffect } from 'react';
import { Sandpack, SandpackProvider, SandpackLayout, SandpackCodeEditor } from '@codesandbox/sandpack-react';
import './CodeEditor.css';

const CodeEditor = ({ currentFile, files, onCodeChange }) => {
  const [sandpackFiles, setSandpackFiles] = useState({});

  // Convert our file structure to Sandpack format
  useEffect(() => {
    if (!files || files.length === 0) return;

    const convertToSandpackFiles = (fileList) => {
      const converted = {};
      
      fileList.forEach(item => {
        if (item.type === 'file') {
          const path = `/${item.name}`;
          converted[path] = {
            code: item.content || ''
          };
        } else if (item.type === 'folder' && item.children) {
          item.children.forEach(child => {
            if (child.type === 'file') {
              const path = `/${item.name}/${child.name}`;
              converted[path] = {
                code: child.content || ''
              };
            }
          });
        }
      });

      // Ensure we have required files
      if (!converted['/src/App.js']) {
        converted['/src/App.js'] = {
          code: `export default function App() {\n  return (\n    <div>\n      <h1>Hello CipherStudio!</h1>\n      <p>Welcome to your React IDE!</p>\n    </div>\n  );\n}`
        };
      }

      if (!converted['/src/index.js']) {
        converted['/src/index.js'] = {
          code: `import React from 'react';\nimport ReactDOM from 'react-dom/client';\nimport App from './App';\n\nconst root = ReactDOM.createRoot(document.getElementById('root'));\nroot.render(<App />);`
        };
      }

      return converted;
    };

    setSandpackFiles(convertToSandpackFiles(files));
  }, [files]);

  const handleCodeChange = (code) => {
    if (onCodeChange && currentFile) {
      onCodeChange(currentFile.name, code);
    }
  };

  // If no current file is selected, show a welcome message
  if (!currentFile) {
    return (
      <div className="code-editor">
        <div className="no-file-selected">
          <h3>👋 Welcome to CipherStudio!</h3>
          <p>Select a file from the explorer to start coding</p>
          <div className="tips">
            <h4>✨ Tips:</h4>
            <ul>
              <li>Click on any file in the explorer to edit it</li>
              <li>Use the + buttons to create new files and folders</li>
              <li>See your changes live in the preview pane</li>
              <li>Save your project anytime using the save button</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="code-editor">
      <div className="editor-header">
        <div className="file-tabs">
          <div className="tab active">
            <span className="tab-icon">📄</span>
            {currentFile.name}
          </div>
        </div>
      </div>
      
      <div className="editor-content">
        {Object.keys(sandpackFiles).length > 0 ? (
          <SandpackProvider
            template="react"
            files={sandpackFiles}
            options={{
              showTabs: false,
              showLineNumbers: true,
              wrapContent: true,
              editorHeight: '100%',
            }}
            customSetup={{
              dependencies: {
                "react": "^18.0.0",
                "react-dom": "^18.0.0"
              }
            }}
          >
            <SandpackLayout>
              <SandpackCodeEditor
                showTabs={false}
                showLineNumbers={true}
                showInlineErrors={true}
                wrapContent={true}
                closableTabs={false}
                onCodeUpdate={(code) => handleCodeChange(code)}
                style={{ 
                  height: 'calc(100vh - 120px)',
                  fontSize: '14px'
                }}
              />
            </SandpackLayout>
          </SandpackProvider>
        ) : (
          <div className="loading-editor">
            <p>Loading editor...</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CodeEditor;