import { createRoot } from 'react-dom/client';
import App from './app/App';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/nunito/latin-900.css';
import './hd.css';

const rootEl = document.getElementById('root');
if (rootEl) createRoot(rootEl).render(<App />);
