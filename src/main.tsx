import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

registerSW({immediate: true});

createRoot(document.getElementById('root')!).render(<App />);

// Fade out the splash once the app has painted
requestAnimationFrame(() => {
  setTimeout(() => {
    const splash = document.getElementById('forma-splash');
    if (splash) {
      splash.classList.add('splash-exit');
      setTimeout(() => splash.remove(), 650);
    }
  }, 750);
});
