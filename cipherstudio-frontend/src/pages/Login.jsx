import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Login.css';

const Login = () => {
  const navigate = useNavigate();
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    username: ''
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    // Simulate API call delay
    setTimeout(() => {
      if (isLoginMode) {
        // Login logic
        if (formData.email && formData.password) {
          localStorage.setItem('cipherStudioUser', JSON.stringify({
            email: formData.email,
            username: formData.username || 'Student'
          }));
          alert('Login successful! Redirecting to IDE...');
          navigate('/ide');
        } else {
          alert('Please fill in all required fields');
        }
      } else {
        // Signup logic
        if (formData.email && formData.password && formData.confirmPassword && formData.username) {
          if (formData.password !== formData.confirmPassword) {
            alert('Passwords do not match');
          } else {
            localStorage.setItem('cipherStudioUser', JSON.stringify({
              email: formData.email,
              username: formData.username
            }));
            alert('Account created successfully! Redirecting to IDE...');
            navigate('/ide');
          }
        } else {
          alert('Please fill in all required fields');
        }
      }
      setIsLoading(false);
    }, 1000);
  };

  const toggleMode = () => {
    setIsLoginMode(!isLoginMode);
    setFormData({
      email: '',
      password: '',
      confirmPassword: '',
      username: ''
    });
  };

  const goHome = () => {
    navigate('/');
  };

  const skipLogin = () => {
    navigate('/ide');
  };

  return (
    <div className="login-container">
      <header className="login-header">
        <div className="logo" onClick={goHome}>
          <span className="logo-icon">⚡</span>
          <span className="logo-text">CipherStudio</span>
        </div>
        <button onClick={skipLogin} className="skip-btn">
          Skip & Continue →
        </button>
      </header>

      <main className="login-main">
        <div className="login-card">
          <div className="login-form-section">
            <h2 className="form-title">
              {isLoginMode ? '👋 Welcome Back!' : '🎉 Join CipherStudio!'}
            </h2>
            <p className="form-subtitle">
              {isLoginMode 
                ? 'Sign in to access your saved projects' 
                : 'Create an account to save and manage your projects'
              }
            </p>

            <form onSubmit={handleSubmit} className="login-form">
              {!isLoginMode && (
                <div className="form-group">
                  <label htmlFor="username">Username</label>
                  <input
                    type="text"
                    id="username"
                    name="username"
                    value={formData.username}
                    onChange={handleInputChange}
                    placeholder="Enter your username"
                    required={!isLoginMode}
                  />
                </div>
              )}

              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="Enter your email"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  placeholder="Enter your password"
                  required
                />
              </div>

              {!isLoginMode && (
                <div className="form-group">
                  <label htmlFor="confirmPassword">Confirm Password</label>
                  <input
                    type="password"
                    id="confirmPassword"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    placeholder="Confirm your password"
                    required={!isLoginMode}
                  />
                </div>
              )}

              <button 
                type="submit" 
                className="submit-btn"
                disabled={isLoading}
              >
                {isLoading ? '⏳ Processing...' : (isLoginMode ? '🚀 Sign In' : '✨ Create Account')}
              </button>
            </form>

            <div className="form-footer">
              <p>
                {isLoginMode ? "Don't have an account?" : "Already have an account?"}
                <button onClick={toggleMode} className="toggle-btn">
                  {isLoginMode ? 'Sign up here' : 'Sign in here'}
                </button>
              </p>
              
              <div className="demo-credentials">
                <p className="demo-title">🧪 Demo Credentials:</p>
                <p><strong>Email:</strong> student@cipherstudio.com</p>
                <p><strong>Password:</strong> demo123</p>
              </div>
            </div>
          </div>

          <div className="login-info-section">
            <div className="info-content">
              <h3>🚀 Why Create an Account?</h3>
              <ul className="benefits-list">
                <li>
                  <span className="benefit-icon">💾</span>
                  <div>
                    <strong>Save Your Projects</strong>
                    <p>Keep your React projects safe in the cloud</p>
                  </div>
                </li>
                <li>
                  <span className="benefit-icon">🔄</span>
                  <div>
                    <strong>Sync Across Devices</strong>
                    <p>Access your projects from anywhere</p>
                  </div>
                </li>
                <li>
                  <span className="benefit-icon">🤝</span>
                  <div>
                    <strong>Share & Collaborate</strong>
                    <p>Share projects with classmates and teachers</p>
                  </div>
                </li>
                <li>
                  <span className="benefit-icon">📊</span>
                  <div>
                    <strong>Track Progress</strong>
                    <p>Monitor your coding journey and achievements</p>
                  </div>
                </li>
              </ul>

              <div className="no-account-option">
                <h4>🆓 No Account? No Problem!</h4>
                <p>You can still use CipherStudio without signing up. Projects will be saved locally in your browser.</p>
                <button onClick={skipLogin} className="guest-btn">
                  Continue as Guest
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Login;