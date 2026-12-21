import { useEffect, useState } from 'react';
import { useGame, levelForXp, pilotDisplayName } from '../store';

const NAV: Array<{ id: 'home' | 'hangar' | 'pilots' | 'mobiles' | 'academy' | 'lab' | 'gacha' | 'missions' | 'settings'; label: string }> = [
  { id: 'home', label: 'Inicio' },
  { id: 'hangar', label: 'Hangar' },
  { id: 'pilots', label: 'Pilotos' },
  { id: 'mobiles', label: 'Mobiles' },
  { id: 'academy', label: 'Academia' },
  { id: 'lab', label: 'Laboratorio' },
  { id: 'gacha', label: 'Invocación' },
  { id: 'missions', label: 'Misiones' },
  { id: 'settings', label: 'Ajustes' },
];

export default function Header() {
  const navigate = useGame((s) => s.navigate);
  const screen = useGame((s) => s.screen);
  const [navOpen, setNavOpen] = useState(false);
  useEffect(() => { setNavOpen(false); }, [screen]);
  const profile = useGame((s) => s.profile);
  const selectedPilotId = useGame((s) => s.selectedPilotId);

  return (
    <header className="topbar">
      <div className="brand" onClick={() => navigate('home')} role="button" tabIndex={0}>
        <span className="brand-mark">AA</span>
        <span className="brand-text">
          <strong>Age of Artillery</strong>
          <small>Astral Wars</small>
        </span>
      </div>
      <button type="button" className="btn mobile-nav-toggle" aria-controls="game-navigation" aria-expanded={navOpen}
        onClick={() => setNavOpen(!navOpen)}>Menú</button>
      <nav id="game-navigation" className={`topnav${navOpen ? ' mobile-nav-open' : ''}`}>
        {NAV.map((n) => (
          <button
            key={n.id}
            className={`nav-btn${screen === n.id ? ' active' : ''}`}
            onClick={() => { setNavOpen(false); navigate(n.id); }}
          >
            {n.label}
          </button>
        ))}
      </nav>
      <div className="profile-chip">
        <div className="avatar-dot" />
        <div className="profile-meta">
          <strong>{profile.name}</strong>
          <small>
            Nv. {levelForXp(profile.xp)} · {pilotDisplayName(selectedPilotId)}
          </small>
        </div>
        <div className="currency">
          <span className="coin gold" title="Monedas">◉ {profile.coins}</span>
          <span className="coin cyan" title="Gemas">◆ {profile.gems}</span>
        </div>
      </div>
    </header>
  );
}
