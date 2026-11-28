import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './auth/AuthContext.jsx';
import { BranchProvider } from './branch/BranchContext.jsx';
import './index.css';
import { BrandProvider } from './config/BrandContext.jsx';
import { ThemeProvider } from './config/ThemeContext.jsx';
import { I18nProvider } from './i18n/I18nContext.jsx';
import { registerServiceWorker } from './pwa/pwa.js';

registerServiceWorker();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <I18nProvider>
      <BrandProvider>
        <ThemeProvider>
          <AuthProvider>
            <BranchProvider>
              <App />
            </BranchProvider>
          </AuthProvider>
        </ThemeProvider>
      </BrandProvider>
      </I18nProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
