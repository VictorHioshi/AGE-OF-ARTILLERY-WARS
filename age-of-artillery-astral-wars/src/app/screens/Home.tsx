import { MOBILES } from '../../game/data/mobiles';
import { getPilot } from '../../game/data/pilots';
import { useGame, type Screen } from '../store';
import PilotPortrait from '../components/PilotPortrait';
import MobilePortrait from '../components/MobilePortrait';

const destinations = [
  { screen: 'hangar', symbol: 'hangar', title: 'Hangar', detail: 'Mobiles, pilotos y equipo' },
  { screen: 'academy', symbol: 'academy', title: 'Academia', detail: 'Lecciones y laboratorio' },
  { screen: 'missions', symbol: 'missions', title: 'Misiones', detail: 'Objetivos y recompensas' },
  { screen: 'gacha', symbol: 'summon', title: 'Invocación', detail: 'Recluta nuevos pilotos' },
] satisfies { screen: Screen; symbol: string; title: string; detail: string }[];

const symbols: Record<string, string> = {
  hangar: 'M3 21V8l9-5 9 5v13M7 21v-9h10v9M3 21h18M10 16h4',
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
  const openMatch = (practice: boolean) => {
    const previous = useGame.getState().battleConfig.mode;
    setCfg({ mode: practice ? 'training' : previous === '2v2' ? '2v2' : '1v1' });
    navigate('prepare');
  };
  return (
    <div className="home astral-menu">
      <section className="hero">
        <div className="hero-text">
          <span className="lobby-kicker">AGE OF ARTILLERY</span>
          <h1>Astral <em>Wars</em></h1>
          <p>Elige tu escuadrón. Lee el viento. Domina la arena.</p>
          <div className="hero-actions">
            <button type="button" className="btn primary big" onClick={() => openMatch(false)}>Jugar contra bots</button>
            <button type="button" className="btn" onClick={() => openMatch(true)}>Práctica</button>
          </div>
        </div>
        <div className="hero-art">
          <div className="hero-aura" />
          <svg className="lobby-orbit" viewBox="0 0 420 270" aria-hidden="true">
            <defs><linearGradient id="lobby-rift" x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#ac8aff" stopOpacity=".7"/><stop offset="1" stopColor="#6eeac6" stopOpacity=".14"/>
            </linearGradient></defs>
            <path d="M35 170 C80 67 286 24 380 95 C454 154 308 231 153 229 C47 229 18 200 35 170Z" fill="none" stroke="url(#lobby-rift)" strokeWidth="2"/>
            <ellipse cx="220" cy="135" rx="145" ry="95" fill="none" stroke="#a9e4ff" strokeOpacity=".2" strokeDasharray="3 9"/>
            <path d="M27 214L67 180L103 217L148 201L213 222L277 185L306 212L374 179L419 214V270H0V229Z" fill="#0c102b" fillOpacity=".75"/>
            <path d="M45 106h10m-5-5v10m320 12h12m-6-6v12M303 53h8m-4-4v8" stroke="#fdd882" strokeWidth="2"/>
            <circle cx="340" cy="46" r="17" fill="#f6bc73" fillOpacity=".2"/>
          </svg>
          <div className="lobby-pilot-art"><PilotPortrait pilot={pilot} size={180} /></div>
          <div className="hero-mobile"><MobilePortrait mobile={mobile} size={242} /></div>
          <div className="lobby-stage-ticket">
            <span>ESCUADRÓN ACTIVO</span><strong>{mobile.name}</strong>
            <small>{pilot?.name ?? 'Sin piloto'}</small>
          </div>
        </div>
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
