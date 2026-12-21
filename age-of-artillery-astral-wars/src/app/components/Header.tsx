import { useGame, levelForXp, type Screen } from '../store';

const TEAM: [Screen, string][] = [['hangar', 'Equipo'], ['mobiles', 'Mobiles'], ['pilots', 'Pilotos']];
const LEARN: [Screen, string][] = [['academy', 'Lecciones'], ['lab', 'Laboratorio']];

export default function Header() {
  const navigate = useGame(s => s.navigate);
  const screen = useGame(s => s.screen);
  const profile = useGame(s => s.profile);
  const section = [TEAM, LEARN].find(group => group.some(([id]) => id === screen));
  return (
    <header className="topbar astral-topbar">
      <button className="brand astral-brand" onClick={() => navigate('home')} aria-label="Inicio de Astral Wars">
        <span className="brand-mark" aria-hidden="true">AW</span>
        <span className="brand-text"><strong>Astral Wars</strong><small>Centro de mando</small></span>
      </button>
      {section && <nav className="astral-section-tabs" aria-label="Pantallas de la sección">
        {section.map(([id, label]) => <button className={`nav-btn${id === screen ? ' active' : ''}`} key={id}
          aria-current={id === screen ? 'page' : undefined} onClick={() => navigate(id)}>{label}</button>)}
      </nav>}
      <div className="astral-player">
        <div className="astral-wallet"><span className="coin gold" title="Monedas">◉ {profile.coins}</span><span className="coin cyan" title="Gemas">◆ {profile.gems}</span></div>
        <span className="astral-profile-name">{profile.name} · Nv. {levelForXp(profile.xp)}</span>
        {screen !== 'settings' ? <button type="button" className="btn" onClick={() => navigate('settings')}>Ajustes</button>
          : <button type="button" className="btn" onClick={() => navigate('home')}>Inicio</button>}
      </div>
    </header>
  );
}
