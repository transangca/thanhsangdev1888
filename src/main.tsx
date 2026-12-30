import { createRoot } from 'react-dom/client';
import { AppErrorBoundary } from './components/AppErrorBoundary.tsx';
import App from './App.tsx';
import './index.css';

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  );
}

