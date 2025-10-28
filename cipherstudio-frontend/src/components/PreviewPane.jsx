import React, { useState, useEffect } from 'react';
import { SandpackProvider, SandpackPreview } from '@codesandbox/sandpack-react';
import './PreviewPane.css';

const PreviewPane = ({ files }) => {
  const [sandpackFiles, setSandpackFiles] = useState({});
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Convert our file structure to Sandpack format for preview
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

      // Ensure we have required files for React to work
      if (!converted['/src/App.js']) {
        converted['/src/App.js'] = {
          code: `export default function App() {\n  return (\n    <div style={{padding: '20px', fontFamily: 'Arial, sans-serif'}}>\n      <h1>🚀 Hello CipherStudio!</h1>\n      <p>Welcome to your React IDE!</p>\n      <p>Start editing files to see changes here.</p>\n    </div>\n  );\n}`
        };
      }

      if (!converted['/src/index.js']) {
        converted['/src/index.js'] = {
          code: `import React from 'react';\nimport ReactDOM from 'react-dom/client';\nimport App from './App';\n\nconst root = ReactDOM.createRoot(document.getElementById('root'));\nroot.render(<App />);`
        };
      }

      // Add basic HTML template if not present
      if (!converted['/public/index.html']) {
        converted['/public/index.html'] = {
          code: `<!DOCTYPE html>\n<html>\n<head>\n  <title>CipherStudio Preview</title>\n</head>\n<body>\n  <div id="root"></div>\n</body>\n</html>`
        };
      }

      return converted;
    };

    setSandpackFiles(convertToSandpackFiles(files));
  }, [files]);

  const refreshPreview = () => {
    setIsRefreshing(true);
    // Force re-render by clearing and setting files again
    setTimeout(() => {
      setSandpackFiles({...sandpackFiles});
      setIsRefreshing(false);
    }, 500);
  };

  return (
    <div className="preview-pane">
      <div className="preview-header">
        <h3>🖥️ Live Preview</h3>
        <div className="preview-controls">
          <button 
            onClick={refreshPreview} 
            className="refresh-btn"
            disabled={isRefreshing}
            title="Refresh Preview"
          >
            {isRefreshing ? '🔄' : '↻'}
          </button>
        </div>
      </div>
      
      <div className="preview-content">
        {Object.keys(sandpackFiles).length > 0 ? (
          <SandpackProvider
            template="react"
            files={sandpackFiles}
            options={{
              showTabs: false,
              showLineNumbers: false,
              wrapContent: true,
              autoReload: true,
            }}
            customSetup={{
              dependencies: {
                "react": "^18.0.0",
                "react-dom": "^18.0.0"
              }
            }}
          >
            <SandpackPreview
              style={{ 
                height: 'calc(100vh - 120px)',
                border: '1px solid #e1e5e9',
                borderRadius: '6px'
              }}
              showOpenInCodeSandbox={false}
              showRefreshButton={false}
            />
          </SandpackProvider>
        ) : (
          <div className="no-preview">
            <div className="no-preview-content">
              <h3>🎨 Preview Area</h3>
              <p>Your React application will appear here once you start coding!</p>
              <div className="preview-tips">
                <p><strong>💡 Tips:</strong></p>
                <ul>
                  <li>Changes to your code will update automatically</li>
                  <li>Any React component you create will be rendered here</li>
                  <li>Check the console for any errors or logs</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PreviewPane;