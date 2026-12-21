import { assetUrl, assets } from '../../game/assets/registry';
import { useState } from 'react';
import type { PilotConfig } from '../../game/types';

interface Props {
  pilot: PilotConfig | null;
  size?: number;
  mood?: 'idle' | 'happy';
}

function hexToCss(c: number): string {
  return '#' + c.toString(16).padStart(6, '0');
}

// Ilustración vectorial provisional (placeholder declarado) generada por piloto.
export default function PilotPortrait({ pilot, size = 220, mood = 'idle' }: Props) {
  const [failedFile,setFailedFile] = useState<string | null>(null);
  const uid = pilot?.id ?? 'unknown';
  const portrait = assets.pilots[uid]?.portrait;
  if (portrait && portrait !== failedFile) return <img className="pilot-portrait" src={assetUrl(portrait)}
    width={size} height={size*1.3} alt={pilot?.name ?? 'Piloto'} decoding="async" onError={() => setFailedFile(portrait)} />;
  const colors = pilot?.colors ?? { hair: 0x4a4a52, eyes: 0x74c0fc, outfit: 0x2c1a4a, accent: 0xffd166 };
  const hair = hexToCss(colors.hair);
  const eyes = hexToCss(colors.eyes);
  const outfit = hexToCss(colors.outfit);
  const accent = hexToCss(colors.accent);

  return (
    <svg
      className="pilot-portrait"
      width={size}
      height={size * 1.3}
      viewBox="0 0 200 260"
      role="img"
      aria-label={pilot?.name ?? 'Piloto'}
    >
      <defs>
        <radialGradient id={`aura-${uid}`} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.35" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`outfit-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={outfit} />
          <stop offset="100%" stopColor={hexToCss((colors.outfit >> 1) & 0x7f7f7f)} />
        </linearGradient>
      </defs>
      <circle cx="100" cy="120" r="95" fill={`url(#aura-${uid})`} />
      <path d="M56 120 C48 70 74 44 100 44 C126 44 152 70 144 120 C144 160 138 180 128 190 L72 190 C62 180 56 160 56 120 Z" fill={hair} />
      <path d="M40 260 C40 200 60 180 100 180 C140 180 160 200 160 260 Z" fill={`url(#outfit-${uid})`} stroke={accent} strokeWidth="2" strokeOpacity="0.55" />
      <path d="M62 260 C62 214 76 196 100 196 C124 196 138 214 138 260 Z" fill={accent} opacity="0.22" />
      <path d="M84 185 L100 205 L116 185" fill="none" stroke={accent} strokeWidth="4" />
      <circle cx="100" cy="212" r="9" fill={accent} opacity="0.8" />
      <rect x="88" y="146" width="24" height="22" rx="10" fill="#f1c9a5" />
      <ellipse cx="100" cy="110" rx="42" ry="50" fill="#f6d7b8" />
      <ellipse cx="60" cy="112" rx="6" ry="10" fill="#f1c9a5" />
      <ellipse cx="140" cy="112" rx="6" ry="10" fill="#f1c9a5" />
      <path d="M60 108 C62 70 80 54 100 54 C120 54 138 70 140 108 C132 92 120 84 112 88 C104 92 98 84 88 88 C78 92 68 96 60 108 Z" fill={hair} opacity="0.95" />
      <path d="M60 108 C64 88 74 74 88 68 C76 84 72 96 70 112 Z" fill={hair} opacity="0.8" />
      <ellipse cx="82" cy="112" rx="7" ry="9" fill={eyes} />
      <ellipse cx="118" cy="112" rx="7" ry="9" fill={eyes} />
      <circle cx="82" cy="109" r="2.4" fill="#ffffff" />
      <circle cx="118" cy="109" r="2.4" fill="#ffffff" />
      <path d={mood === 'happy' ? 'M88 136 Q100 146 112 136' : 'M90 138 Q100 142 110 138'} fill="none" stroke="#8a4a3a" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="68" cy="126" rx="8" ry="4" fill="#ff9f9f" opacity="0.35" />
      <ellipse cx="132" cy="126" rx="8" ry="4" fill="#ff9f9f" opacity="0.35" />
      <path d="M70 186 L100 176 L130 186 L130 196 L100 190 L70 196 Z" fill={accent} opacity="0.9" />
      {pilot && (
        <text x="100" y="250" textAnchor="middle" fontSize="12" fill="#f8f5ec" opacity="0.85" fontFamily="Arial">
          {pilot.name}
        </text>
      )}
    </svg>
  );
}
