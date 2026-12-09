import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { AppProvider } from './context/AppContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import App from './App.jsx';
import { applyPendingBundle } from './lib/updates.js';

const render = () => createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <AppProvider>
        <App />
      </AppProvider>
    </ThemeProvider>
  </StrictMode>,
);

// Si hay una actualización descargada se estrena antes de pintar (la vista se recarga sola)
applyPendingBundle().catch(() => false).then(reloading => {
  if (!reloading) return render();
  setTimeout(render, 3000); // por si la recarga no llega
});
