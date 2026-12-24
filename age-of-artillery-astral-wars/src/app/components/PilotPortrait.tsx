import { useState } from 'react';
import { assetUrl, assets } from '../../game/assets/registry';
import { drawBust, type Mood } from '../../game/art/pilot-art';
import type { PilotConfig } from '../../game/types';
import ArtCanvas from './ArtCanvas';

interface Props {
  pilot: PilotConfig | null;
  size?: number;
  mood?: Mood;
  /** Recorte cuadrado de la cara para placas y listas. */
  face?: boolean;
}

export default function PilotPortrait({ pilot, size = 220, mood = 'idle', face = false }: Props) {
  const [failedFile, setFailedFile] = useState<string | null>(null);
  const uid = pilot?.id ?? 'unknown';
  const portrait = assets.pilots[uid]?.portrait;
  if (portrait && portrait !== failedFile) return <img className="pilot-portrait" src={assetUrl(portrait)}
    width={size} height={face ? size : size * 1.3} alt={pilot?.name ?? 'Piloto'} decoding="async" onError={() => setFailedFile(portrait)} />;
  return <ArtCanvas className={`pilot-portrait${face ? ' face' : ''}`} w={face ? 136 : 216} h={face ? 136 : 260} size={size} px={face ? 44 : undefined}
    label={pilot?.name ?? 'Piloto'} art={`${uid}|${mood}|${face}`}
    draw={(ctx) => { ctx.translate(face ? -32 : 8, face ? -32 : 0); drawBust(ctx, pilot, mood); }} />;
}
