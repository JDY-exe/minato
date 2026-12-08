import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { ThemeProvider } from './components/ThemeProvider';
import { App } from './App';
import './styles/index.css';
import './site.css';

// Render before the document's first paint so page transitions capture real content.
flushSync(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </StrictMode>,
  );
});
