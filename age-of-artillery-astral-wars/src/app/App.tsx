import { useEffect } from 'react';
import { useGame } from './store';
import { bridge } from '../game/bridge';
import Inicio from './hd/Inicio';
import Combate from './hd/Combate';
import Armario from './hd/Armario';

/** Diseño aprobado: inicio y combate con arte pintado. Las pantallas en píxel siguen en screens/, sin enlazar. */
export default function App() {
  const screen = useGame((s) => s.screen);
  const quality = useGame((s) => s.settings.quality);
  useEffect(() => { bridge.quality = quality; }, [quality]);
  return screen === 'battle' ? <Combate /> : screen === 'armario' ? <Armario /> : <Inicio />;
}
