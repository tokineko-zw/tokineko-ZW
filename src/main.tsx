import { createRoot } from 'react-dom/client';
import '@fontsource/noto-serif-sc/400.css';
import '@fontsource/noto-serif-sc/600.css';
import App from './App.tsx';
import './index.css';

const root = document.getElementById('root')!;
// Preserve the localized 404 returned by the server for unknown routes.
if (!root.querySelector('[data-page-not-found]')) createRoot(root).render(<App />);
