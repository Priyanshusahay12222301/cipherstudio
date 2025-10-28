import React from 'react';
import { useNavigate } from 'react-router-dom';
import './Home.css';

const Home = () => {
  const navigate = useNavigate();

  const startCoding = () => {
    navigate('/ide');
  };

  const goToLogin = () => {
    navigate('/login');
  };

  return (
    <div className="home-container">
      <header className="home-header">
        <nav className="home-nav">
          <div className="logo">
            <span className="logo-icon">⚡</span>
            <span className="logo-text">CipherStudio</span>
          </div>
          <div className="nav-links">
            <button onClick={goToLogin} className="nav-btn">
              Login
            </button>
          </div>
        </nav>
      </header>

      <main className="home-main">
        <section className="hero-section">
          <div className="hero-content">
            <h1 className="hero-title">
              Welcome to <span className="highlight">CipherStudio</span>
            </h1>
            <p className="hero-subtitle">
              A powerful, browser-based React IDE built for students and developers
            </p>
            <p className="hero-description">
              Create, edit, and preview React applications instantly. 
              No setup required - just start coding!
            </p>
            
            <div className="hero-actions">
              <button onClick={startCoding} className="primary-btn">
                🚀 Start Coding Now
              </button>
              <button onClick={goToLogin} className="secondary-btn">
                📝 Login to Save Projects
              </button>
            </div>
          </div>
          
          <div className="hero-preview">
            <div className="ide-mockup">
              <div className="mockup-header">
                <div className="mockup-controls">
                  <span className="control red"></span>
                  <span className="control yellow"></span>
                  <span className="control green"></span>
                </div>
                <span className="mockup-title">CipherStudio IDE</span>
              </div>
              <div className="mockup-content">
                <div className="mockup-sidebar">
                  <div className="mockup-file">📁 src</div>
                  <div className="mockup-file">📄 App.js</div>
                  <div className="mockup-file">📄 index.js</div>
                </div>
                <div className="mockup-editor">
                  <div className="mockup-code">
                    <div className="code-line">
                      <span className="keyword">function</span> App() {"{"}
                    </div>
                    <div className="code-line">
                      &nbsp;&nbsp;<span className="keyword">return</span> (
                    </div>
                    <div className="code-line">
                      &nbsp;&nbsp;&nbsp;&nbsp;&lt;<span className="tag">h1</span>&gt;Hello World!&lt;/<span className="tag">h1</span>&gt;
                    </div>
                    <div className="code-line">
                      &nbsp;&nbsp;);
                    </div>
                    <div className="code-line">{"}"}</div>
                  </div>
                </div>
                <div className="mockup-preview">
                  <div className="preview-content">
                    <h1>Hello World!</h1>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="features-section">
          <h2>Why Choose CipherStudio?</h2>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">⚡</div>
              <h3>Lightning Fast</h3>
              <p>Instant setup with no installation required. Start coding React immediately in your browser.</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon">🎨</div>
              <h3>Live Preview</h3>
              <p>See your React components render in real-time as you type. No need to refresh or rebuild.</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon">💾</div>
              <h3>Save & Share</h3>
              <p>Save your projects locally or to the cloud. Share your creations with friends and classmates.</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon">🔧</div>
              <h3>Full IDE Experience</h3>
              <p>Complete file management, syntax highlighting, and error detection - just like a desktop IDE.</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon">🌙</div>
              <h3>Dark & Light Themes</h3>
              <p>Choose between beautiful dark and light themes to match your coding preferences.</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon">📱</div>
              <h3>Responsive Design</h3>
              <p>Works perfectly on desktop, tablet, and mobile devices. Code anywhere, anytime.</p>
            </div>
          </div>
        </section>

        <section className="cta-section">
          <div className="cta-content">
            <h2>Ready to Start Your React Journey?</h2>
            <p>Join thousands of students learning React with CipherStudio</p>
            <button onClick={startCoding} className="cta-btn">
              Launch IDE Now →
            </button>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <p>&copy; 2025 CipherStudio. Built with ❤️ for students and developers.</p>
      </footer>
    </div>
  );
};

export default Home;