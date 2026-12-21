import { assetUrl, assets } from '../../game/assets/registry';
import { useState } from 'react';
import type { MobileConfig } from '../../game/types';

interface Props {
  mobile: MobileConfig;
  size?: number;
}

function hexToCss(c: number): string {
  return '#' + c.toString(16).padStart(6, '0');
}

// Ilustración vectorial provisional de los mobiles (placeholder declarado).
export default function MobilePortrait({ mobile, size = 260 }: Props) {
  const [failedFile,setFailedFile] = useState<string | null>(null);
  const uid = mobile.id;
  const portrait = assets.mobiles[uid]?.portrait;
  if (portrait && portrait !== failedFile) return <img className="mobile-portrait" src={assetUrl(portrait)}
    width={size} height={size*0.75} alt={mobile.name} decoding="async" onError={() => setFailedFile(portrait)} />;
  const p = hexToCss(mobile.colors.primary);
  const s = hexToCss(mobile.colors.secondary);
  const g = hexToCss(mobile.colors.glow);
  const a = hexToCss(mobile.colors.accent);

  return (
    <svg
      className="mobile-portrait"
      width={size}
      height={size * 0.75}
      viewBox="0 0 240 180"
      role="img"
      aria-label={mobile.name}
    >
      <defs>
        <linearGradient id={`mg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p} />
          <stop offset="100%" stopColor={s} />
        </linearGradient>
        <radialGradient id={`mglow-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={g} stopOpacity="0.45" />
          <stop offset="100%" stopColor={g} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="120" cy="150" rx="70" ry="16" fill={g} opacity="0.12" />
      <ellipse cx="120" cy="84" rx="70" ry="50" fill={`url(#mglow-${uid})`} />
      <path d="M92 108 L86 146 L96 148 L102 116 Z" fill={s} />
      <path d="M148 108 L154 146 L144 148 L138 116 Z" fill={s} />
      <path d="M110 112 L108 148 L116 148 L118 116 Z" fill={s} />
      <path d="M130 112 L132 148 L124 148 L122 116 Z" fill={s} />
      {mobile.silhouette === 'dragon' && (
        <>
          <path d="M92 84 L52 42 L88 78 Z" fill={p} opacity="0.8" />
          <path d="M148 84 L188 42 L152 78 Z" fill={p} opacity="0.8" />
          <path d="M88 96 L60 118 L92 108 Z" fill={s} />
        </>
      )}
      {mobile.silhouette === 'angel' && (
        <>
          <path d="M90 88 L44 56 L82 104 Z" fill="#ffffff" opacity="0.7" />
          <path d="M150 88 L196 56 L158 104 Z" fill="#ffffff" opacity="0.7" />
          <ellipse cx="120" cy="38" rx="26" ry="7" fill="none" stroke={g} strokeWidth="3" opacity="0.9" />
        </>
      )}
      {mobile.silhouette === 'fox' && (
        <>
          <path d="M92 86 L36 60 L88 104 Z" fill={p} opacity="0.8" />
          <path d="M96 78 L52 34 L104 88 Z" fill={p} opacity="0.6" />
          <path d="M148 78 L188 34 L136 88 Z" fill={p} opacity="0.6" />
          <path d="M104 58 L112 34 L122 58 Z" fill={p} />
          <path d="M136 58 L128 34 L118 58 Z" fill={p} />
        </>
      )}
      {mobile.silhouette === 'colossus' && (
        <>
          <rect x="62" y="58" width="30" height="26" rx="6" fill={s} />
          <rect x="148" y="58" width="30" height="26" rx="6" fill={s} />
          <rect x="70" y="64" width="14" height="14" fill={g} opacity="0.8" />
          <rect x="156" y="64" width="14" height="14" fill={g} opacity="0.8" />
        </>
      )}
      {mobile.silhouette === 'spider' && (
        <path d="M96 92 L46 72 M144 92 L194 72 M98 104 L52 124 M142 104 L188 124" stroke={s} strokeWidth="5" fill="none" />
      )}
      {mobile.silhouette === 'shark' && (
        <path d="M112 56 L128 20 L142 56 Z" fill={p} />
      )}
      {mobile.silhouette === 'flower' && (
        <>
          {[0, 72, 144, 216, 288].map((deg) => (
            <circle
              key={deg}
              cx={120 + Math.cos((deg * Math.PI) / 180) * 22}
              cy={60 + Math.sin((deg * Math.PI) / 180) * 14}
              r="10"
              fill={a}
              opacity="0.85"
            />
          ))}
          <circle cx="120" cy="60" r="8" fill={g} />
        </>
      )}
      {mobile.silhouette === 'orb' && (
        <>
          <circle cx="120" cy="90" r="46" fill="none" stroke={g} strokeWidth="3" opacity="0.9" />
          <circle cx="120" cy="90" r="30" fill="none" stroke={g} strokeWidth="2" opacity="0.6" />
        </>
      )}
      {mobile.silhouette === 'clock' && (
        <>
          <circle cx="120" cy="90" r="42" fill="none" stroke={g} strokeWidth="4" />
          <path d="M120 90 L120 56 M120 90 L142 100" stroke={g} strokeWidth="3" fill="none" />
        </>
      )}
      <ellipse cx="120" cy="90" rx="52" ry="34" fill={`url(#mg-${uid})`} stroke={g} strokeWidth="2" />
      <ellipse cx="120" cy="82" rx="20" ry="12" fill={g} opacity="0.9" />
      <circle cx="120" cy="80" r="6" fill={s} />
      <path d="M120 74 L204 44 L206 54 L126 84 Z" fill={s} stroke={g} strokeWidth="2" />
      <circle cx="204" cy="48" r="6" fill={g} />
      <path d="M92 118 L148 118" stroke={a} strokeWidth="3" opacity="0.8" />
      <circle cx="92" cy="100" r="4" fill={a} />
      <circle cx="148" cy="100" r="4" fill={a} />
      <text x="120" y="172" textAnchor="middle" fontSize="12" fill="#f8f5ec" opacity="0.9" fontFamily="Arial">
        {mobile.name}
      </text>
    </svg>
  );
}
