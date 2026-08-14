import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/flank/theme/index.css.ts';
import App from './App';
import RequireAccess from './components/RequireAccess';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RequireAccess>
      <App />
    </RequireAccess>
  </StrictMode>
);
