import { useState } from 'react';
import { assetUrl, assets } from '../../game/assets/registry';
import { ART_W, drawMobileWhole } from '../../game/art/mobile-art';
import type { MobileConfig, PilotConfig } from '../../game/types';
import ArtCanvas from './ArtCanvas';

interface Props {
  mobile: MobileConfig;
  size?: number;
  /** Piloto montado; sin definir, solo se dibuja la máquina. */
  pilot?: PilotConfig | null;
}

export default function MobilePortrait({ mobile, size = 260, pilot }: Props) {
  const [failedFile, setFailedFile] = useState<string | null>(null);
  const portrait = assets.mobiles[mobile.id]?.portrait;
  if (portrait && portrait !== failedFile) return <img className="mobile-portrait" src={assetUrl(portrait)}
    width={size} height={size * 0.75} alt={mobile.name} decoding="async" onError={() => setFailedFile(portrait)} />;
  // Sin piloto se recorta el espacio libre de arriba.
  const top = pilot === undefined ? 34 : 0;
  return <ArtCanvas className="mobile-portrait" w={ART_W + 12} h={196 - top} size={size} label={mobile.name}
    art={`${mobile.id}|${pilot === undefined ? '-' : pilot?.id}`}
    draw={(ctx) => { ctx.translate(8, -top); drawMobileWhole(ctx, mobile, pilot); }} />;
}
