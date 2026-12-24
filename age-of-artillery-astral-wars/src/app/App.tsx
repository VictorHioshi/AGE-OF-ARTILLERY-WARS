import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { useGame } from './store';
import { bridge } from '../game/bridge';
import MatchSetup, { MatchLoadout } from './screens/MatchSetup';
import Header from './components/Header';
import SceneBackdrop from './components/SceneBackdrop';
import Home from './screens/Home';
import BattleScreen from './screens/BattleScreen';
import Style from './screens/Style';
import Hangar from './screens/Hangar';
import Pilots from './screens/Pilots';
import MobilesScreen from './screens/Mobiles';
import Academy from './screens/Academy';
import Lab from './screens/Lab';
import Gacha from './screens/Gacha';
import Missions from './screens/Missions';
import Settings from './screens/Settings';

export default function App() {
  const screen = useGame((s) => s.screen);
  const ensureMissions = useGame((s) => s.ensureMissions);
  const quality = useGame((s) => s.settings.quality);
  const mapId = useGame((s) => s.battleConfig.mapId);

  useEffect(() => {
    ensureMissions();
  }, [ensureMissions]);

  useEffect(() => {
    bridge.quality = quality;
  }, [quality]);

  useEffect(() => { window.scrollTo(0, 0); }, [screen]);

  if (screen === 'battle') return <BattleScreen />;

  let content: ReactNode;
  switch (screen) {
    case 'prepare': content = <MatchSetup />; break;
    case 'loadout': content = <MatchLoadout />; break;
    case 'style': content = <Style />; break;
    case 'hangar': content = <Hangar />; break;
    case 'pilots': content = <Pilots />; break;
    case 'mobiles': content = <MobilesScreen />; break;
    case 'academy': content = <Academy />; break;
    case 'lab': content = <Lab />; break;
    case 'gacha': content = <Gacha />; break;
    case 'missions': content = <Missions />; break;
    case 'settings': content = <Settings />; break;
    default: content = <Home />; break;
  }

  return (
    <div className={`app-shell screen-${screen}`}>
      <SceneBackdrop mapId={mapId} />
      <Header />
      <main className="app-main">{content}</main>
      <footer className="app-footer">
        <span>Age of Artillery: Astral Wars</span>
        <span>Prototipo local jugable · multijugador online pendiente (Fase C)</span>
      </footer>
    </div>
  );
}
