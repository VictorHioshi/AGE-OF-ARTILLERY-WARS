import { createRoot } from 'react-dom/client';
import App from './app/App';
import '@fontsource/jersey-15/latin-400.css';
import '@fontsource/press-start-2p/latin-400.css';
import './styles.css';
import './pixel.css';

// Phaser dibuja texto en canvas: la fuente debe estar cargada antes del primer combate.
void document.fonts?.load('16px "Press Start 2P"', '¡BOOM!');

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(<App />);
}
