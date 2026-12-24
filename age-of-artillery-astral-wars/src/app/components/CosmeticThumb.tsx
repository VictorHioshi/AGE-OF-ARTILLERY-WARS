import { AURAS, drawPet, SKIN_GLOW, WINGS } from '../../game/art/fx';
import { cel, E, fill, P } from '../../game/art/ink';
import { drawMobileLayer } from '../../game/art/mobile-art';
import type { Cosmetic } from '../../game/data/cosmetics';
import type { MobileConfig } from '../../game/types';
import ArtCanvas from './ArtCanvas';

const TRAIL: Record<string, number[]> = { rainbow: [0xff5f6d, 0xffa53d, 0xffe14a, 0x5fe07a, 0x59b8ff], comet: [0x3f6bff, 0x7fdcff, 0xffffff, 0x7fdcff, 0x3f6bff] };

export default function CosmeticThumb({ item, mobile }: { item: Cosmetic; mobile: MobileConfig }) {
  return <ArtCanvas className="cosmetic-thumb" w={100} h={100} size={76} px={50} art={`cos|${item.slot}|${item.id}|${item.slot === 'skin' ? mobile.id : ''}`} draw={(ctx) => {
    if (item.id === 'none' && item.slot !== 'skin') { cel(ctx, P('M28 22 L50 44 L72 22 L80 30 L58 52 L80 74 L72 82 L50 60 L28 82 L20 74 L42 52 L20 30 Z'), 0x8d84c8); return; }
    if (item.slot === 'pet') { ctx.translate(50, 54); ctx.scale(1.1, 1.1); drawPet(ctx, item.id, 'idle', 0.1, 1); }
    else if (item.slot === 'aura') { ctx.translate(52, 62); ctx.scale(0.33, 0.33); AURAS[item.id]?.back?.(ctx, 0.3, 3); AURAS[item.id]?.front?.(ctx, 0.3, 3); }
    else if (item.slot === 'wings') { ctx.translate(94, 78); ctx.scale(0.66, 0.66); WINGS[item.id]?.back?.(ctx, 0.05, 0); }
    else if (item.slot === 'skin') { if (SKIN_GLOW[item.id]) fill(ctx, E(50, 54, 44), SKIN_GLOW[item.id], 0.9); ctx.translate(2, 2); ctx.scale(0.44, 0.5); ctx.translate(0, -28); drawMobileLayer(ctx, mobile, 'back', null, 'idle', item.id); drawMobileLayer(ctx, mobile, 'body', null, 'idle', item.id); }
    else {
      const bands = TRAIL[item.id];
      if (bands) bands.forEach((c, i) => fill(ctx, P(`M4 ${76 + i * 5} Q46 ${66 + i * 5} 76 ${22 + i * 5} v6 Q46 ${72 + i * 5} 4 ${82 + i * 5} Z`), c));
      else for (const [x, y, r] of [[14, 82, 6], [32, 70, 8], [50, 54, 10], [66, 38, 12]]) cel(ctx, item.id === 'hearts' ? P(`M${x} ${y + r} L${x - r} ${y} Q${x - r} ${y - r} ${x} ${y - r * 0.4} Q${x + r} ${y - r} ${x + r} ${y} Z`) : P(`M${x} ${y - r} l${r * 0.3} ${r * 0.7} ${r * 0.7} ${r * 0.3} ${-r * 0.7} ${r * 0.3} ${-r * 0.3} ${r * 0.7} ${-r * 0.3} ${-r * 0.7} ${-r * 0.7} ${-r * 0.3} ${r * 0.7} ${-r * 0.3} z`), item.id === 'hearts' ? 0xff7fae : 0xffe27a, { lw: 2.4 });
      cel(ctx, E(80, 24, 11), 0xff8a3d);
    }
  }} />;
}
