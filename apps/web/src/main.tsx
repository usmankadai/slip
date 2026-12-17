import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@slip/ui/fonts.css';
import '@slip/ui/tokens.css';
import '@slip/ui/base.css';
import { App } from './App.tsx';
import { installPerfApi } from './dev/perfApi.ts';
import { reportError, startMonitoring } from './monitoring/report.ts';

if (new URLSearchParams(location.search).has('perf')) installPerfApi();

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

// React passes errors it could not recover from here. They are logged as React would, and
// reported when error reporting is on.
createRoot(root, {
  onUncaughtError: (error) => {
    console.error(error);
    reportError(error, 'page', { react: 'uncaught' });
  },
  onRecoverableError: (error) => {
    console.error(error);
    reportError(error, 'page', { react: 'recoverable' });
  },
}).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

startMonitoring();
