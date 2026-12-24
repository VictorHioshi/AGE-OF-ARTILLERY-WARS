import { MOBILES } from '../../game/data/mobiles';
import { getPilot } from '../../game/data/pilots';
import { useGame, type Screen } from '../store';
import PilotPortrait from '../components/PilotPortrait';
import AvatarStage from '../components/AvatarStage';

const destinations = [
  { screen: 'hangar', symbol: 'hangar', title: 'Hangar', detail: 'Mobiles, pilotos y equipo' },
  { screen: 'style', symbol: 'style', title: 'Estilo', detail: 'Auras, alas y mascotas' },
  { screen: 'academy', symbol: 'academy', title: 'Academia', detail: 'Lecciones y laboratorio' },
  { screen: 'missions', symbol: 'missions', title: 'Misiones', detail: 'Objetivos y recompensas' },
  { screen: 'gacha', symbol: 'summon', title: 'Invocación', detail: 'Recluta nuevos pilotos' },
] satisfies { screen: Screen; symbol: string; title: string; detail: string }[];

const symbols: Record<string, string> = {
  hangar: 'M3 21V8l9-5 9 5v13M7 21v-9h10v9M3 21h18M10 16h4',
  style: 'M12 3l2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4ZM19 3v4M17 5h4',
  academy: 'M3 6c4-2 7-1 9 1 2-2 5-3 9-1v13c-4-2-7-1-9 1-2-2-5-3-9-1ZM12 7v13',
  missions: 'M8 5H5v16h14V5h-3M8 3h8v5H8zM8 14l3 3 5-5',
  summon: 'M12 2l8 6v8l-8 6-8-6V8ZM12 2v20M4 8l16 8M20 8 4 16',
};

export default function Home() {
  const navigate = useGame(s => s.navigate);
  const setCfg = useGame(s => s.setBattleConfig);
  const pilot = getPilot(useGame(s => s.selectedPilotId));
  const mobileId = useGame(s => s.selectedMobileId);
  const mobile = MOBILES.find(m => m.id === mobileId) ?? MOBILES[0];
  const equip = useGame(s => s.equip);
  const openMatch = (practice: boolean) => {
    const previous = useGame.getState().battleConfig.mode;
    setCfg({ mode: practice ? 'training' : previous === '2v2' ? '2v2' : '1v1' });
    navigate('prepare');
  };
  return (
    <div className="home astral-menu">
      <section className="hero">
        <div className="hero-text">
          <h1>Astral <em>Wars</em></h1>
          <p>Lee el viento, carga el tiro y derriba al rival.</p>
          <div className="hero-actions">
            <button type="button" className="btn primary big" onClick={() => openMatch(false)}>¡A combatir!</button>
            <button type="button" className="btn big" onClick={() => openMatch(true)}>Práctica</button>
          </div>
        </div>
        <button type="button" className="hero-art" onClick={() => navigate('style')} aria-label={`Tu equipo: ${mobile.name} con ${pilot?.name ?? 'sin piloto'}. Abrir el vestidor`}>
          <span className="hero-pilot"><PilotPortrait pilot={pilot} size={270} mood="fierce" /></span>
          <span className="hero-mobile"><AvatarStage mobile={mobile} pilot={pilot} equip={equip} width={400} /></span>
          <span className="hero-tag"><strong>{pilot?.name ?? 'Sin piloto'}</strong><small>{mobile.name}</small></span>
        </button>
      </section>
      <nav className="astral-destinations" aria-label="Secciones de Astral Wars">
        {destinations.map(item => (
          <button className="astral-destination" key={item.screen} onClick={() => navigate(item.screen)}>
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5"><path d={symbols[item.symbol]} strokeLinejoin="round" strokeLinecap="round" /></svg>
            <span><strong>{item.title}</strong><small>{item.detail}</small></span>
          </button>
        ))}
      </nav>
    </div>
  );
}
