import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/fraunces/wght.css';
import '@fontsource-variable/fraunces/wght-italic.css';
import '@fontsource-variable/manrope/wght.css';
import './styles/base.css';
import './styles/shell.css';
import './styles/dashboard.css';
import './styles/vocab.css';
import './styles/study.css';
import './styles/report.css';
import './styles/glass.css';
import App from './App';
import { StudyProvider } from './state/StudyContext';
import { ToastProvider } from './state/ToastContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <StudyProvider>
        <App />
      </StudyProvider>
    </ToastProvider>
  </StrictMode>,
);
