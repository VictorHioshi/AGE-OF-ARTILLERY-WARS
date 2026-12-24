import type { MobileConfig, PilotConfig } from '../types';
import type { Equip } from '../data/cosmetics';
import { AURA_LIGHT, AURAS, drawPet, FX, NATIVE, PET, SKIN_FX, SKIN_GLOW, WINGS } from './fx';
import type { Ctx } from './ink';
import { ART_CX, ART_CY, ART_H, ART_LIFT, ART_UNIT, ART_W, designOf, drawGun, drawMobileLayer, hovers, mountOf } from './mobile-art';
import { drawChibi, type Mood } from './pilot-art';
import { outline, pixelate, pixelSheet, PX } from './pixel';

/** Píxeles de arte por unidad de diseño. */
export const SPRITE = ART_UNIT / PX;
export const CHIBI = { w: 150, h: 160, x: 74, y: 140 };
export const PET_K = 0.9 / PX;

export interface Sheet { canvas: HTMLCanvasElement; w: number; h: number; frames: number }
// Compartida por combate, vestidor y portada: cada sprite se dibuja una sola vez.
const sprites = new Map<string, HTMLCanvasElement>();
const sheets = new Map<string, Sheet>();

export function sprite(key: string, w: number, h: number, draw: (ctx: Ctx) => void): HTMLCanvasElement {
  let s = sprites.get(key);
  if (!s) { s = pixelate(w * SPRITE, h * SPRITE, draw, SPRITE); sprites.set(key, s); }
  return s;
}
function sheet(key: string, box: typeof FX, unit: number, draw: (ctx: Ctx, t: number, f: number) => void): Sheet {
  let s = sheets.get(key);
  if (!s) { s = pixelSheet(box.w, box.h, box.frames, unit, (ctx, f) => { ctx.translate(box.x, box.y); draw(ctx, f / box.frames, f); }); sheets.set(key, s); }
  return s;
}

export const mobileKey = (m: MobileConfig, layer: string, skin = 'none'): string => `mobile-${m.id}-${layer}-${skin}`;
export const mobileSprite = (m: MobileConfig, layer: 'back' | 'body', skin = 'none'): HTMLCanvasElement =>
  sprite(mobileKey(m, layer, skin), ART_W, ART_H, (ctx) => drawMobileLayer(ctx, m, layer, null, 'idle', skin));
export function mobileOutline(m: MobileConfig, layer: 'back' | 'body', skin = 'none'): HTMLCanvasElement {
  const key = mobileKey(m, `${layer}-line`, skin);
  let s = sprites.get(key);
  if (!s) { s = outline(mobileSprite(m, layer, skin)); sprites.set(key, s); }
  return s;
}
export const gunSprite = (m: MobileConfig, skin = 'none'): HTMLCanvasElement => {
  const len = mountOf(m).length * 2;
  return sprite(mobileKey(m, 'gun', skin), len + 44, 48, (ctx) => { ctx.translate(24, 24); drawGun(ctx, m, len, skin); });
};
export const pilotKey = (id: string | null, mood: Mood): string => `pilot-${id ?? 'none'}-${mood}`;
export const pilotSprite = (p: PilotConfig | null, mood: Mood): HTMLCanvasElement =>
  sprite(pilotKey(p?.id ?? null, mood), CHIBI.w, CHIBI.h, (ctx) => { ctx.translate(CHIBI.x, CHIBI.y); drawChibi(ctx, p, mood); });

export type FxLayer = 'auraBack' | 'nativeBack' | 'wings' | 'nativeFront' | 'skin' | 'auraFront';
/** Capas animadas que lleva un avatar, de atrás hacia delante. */
export function fxSheets(m: MobileConfig, equip: Equip): Partial<Record<FxLayer, { key: string; sheet: Sheet }>> {
  const out: Partial<Record<FxLayer, { key: string; sheet: Sheet }>> = {};
  const put = (layer: FxLayer, key: string, draw?: (ctx: Ctx, t: number, f: number) => void) => { if (draw) out[layer] = { key, sheet: sheet(key, FX, SPRITE, draw) }; };
  const aura = AURAS[equip.aura];
  const native = NATIVE[m.silhouette];
  put('auraBack', `fx-${equip.aura}-back`, aura?.back);
  put('nativeBack', `fx-${m.silhouette}-back`, native.back);
  put('wings', `fx-wings-${equip.wings}`, WINGS[equip.wings]?.back);
  put('nativeFront', `fx-${m.silhouette}-front`, native.front);
  put('skin', `fx-skin-${equip.skin}`, SKIN_FX[equip.skin]?.front);
  put('auraFront', `fx-${equip.aura}-front`, aura?.front);
  return out;
}
export const petSheet = (kind: string, mood: 'idle' | 'happy' | 'sad'): { key: string; sheet: Sheet } => {
  const key = `pet-${kind}-${mood}`;
  return { key, sheet: sheet(key, PET, PET_K, (ctx, t, f) => drawPet(ctx, kind, mood, t, f)) };
};

const tinted = new Map<string, HTMLCanvasElement>();
function tint(src: HTMLCanvasElement, key: string, color: string): HTMLCanvasElement {
  let c = tinted.get(key);
  if (!c) {
    c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    const ctx = c.getContext('2d') as Ctx;
    ctx.drawImage(src, 0, 0); ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = color; ctx.fillRect(0, 0, c.width, c.height);
    tinted.set(key, c);
  }
  return c;
}

/** Compone el avatar completo en un lienzo de píxeles de arte; (x, y) es el centro del mobile. */
export function composeAvatar(ctx: Ctx, m: MobileConfig, pilot: PilotConfig | null, equip: Equip, x: number, y: number, time: number): void {
  const f = Math.floor(time * 10);
  const step = f / 10;
  const px = (v: number) => Math.round(v / PX);
  const float = px(hovers(m) ? Math.sin(step * 2.2) * 3 - 3 : 0);
  const breath = Math.sin(step * 3.2) > 0.1 ? 1 : 0;
  const by = y + float;
  const at = (img: HTMLCanvasElement, wx: number, wy: number, ox: number, oy: number, rot = 0) => {
    ctx.save(); ctx.translate(Math.round(x + wx / PX), Math.round(by + wy / PX)); if (rot) ctx.rotate(rot);
    ctx.drawImage(img, -Math.round(img.width * ox), -Math.round(img.height * oy)); ctx.restore();
  };
  const fx = fxSheets(m, equip);
  const layer = (k: FxLayer) => {
    const s = fx[k]?.sheet; if (!s) return;
    ctx.drawImage(s.canvas, (f % s.frames) * s.w, 0, s.w, s.h, Math.round(x - FX.x * SPRITE), Math.round(by + ART_LIFT / PX - FX.y * SPRITE), s.w, s.h);
  };
  ctx.imageSmoothingEnabled = false;
  const light = AURA_LIGHT[equip.aura] ?? SKIN_GLOW[equip.skin];
  if (light !== undefined) {
    const c = '#' + light.toString(16).padStart(6, '0'); const r = 150 / PX;
    const g = ctx.createRadialGradient(x, y - 24, 0, x, y - 24, r); g.addColorStop(0, c + 'cc'); g.addColorStop(1, c + '00');
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(x - r, y - 24 - r, r * 2, r * 2); ctx.restore();
  }
  layer('auraBack');
  ctx.fillStyle = '#1d183855'; ctx.beginPath(); ctx.ellipse(x, y + 21 / PX, 60 / PX, 9 / PX, 0, 0, Math.PI * 2); ctx.fill();
  layer('nativeBack');
  const sway = Math.round(Math.sin(step * (hovers(m) ? 4 : 2.4)) * 2) * 0.04;
  const B = [(78 - ART_CX) * ART_UNIT, (140 - ART_CY) * ART_UNIT + ART_LIFT, 78 / ART_W, 140 / ART_H] as const;
  const glow = SKIN_GLOW[equip.skin];
  if (glow) {
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(step * 4); const color = '#' + glow.toString(16).padStart(6, '0');
    at(tint(mobileOutline(m, 'back', equip.skin), `${m.id}-back-${equip.skin}`, color), ...B, sway); at(tint(mobileOutline(m, 'body', equip.skin), `${m.id}-body-${equip.skin}`, color), 0, 22, ART_CX / ART_W, 190 / ART_H); ctx.globalAlpha = 1;
  }
  at(mobileSprite(m, 'back', equip.skin), ...B, sway);
  at(mobileSprite(m, 'body', equip.skin), 0, 22, ART_CX / ART_W, 190 / ART_H);
  layer('wings');
  const seat = designOf(m).seat;
  const mood: Mood = (step * 0.31) % 1 < 0.035 ? 'blink' : 'idle';
  at(pilotSprite(pilot, mood), (seat[0] - ART_CX) * ART_UNIT, (seat[1] - ART_CY) * ART_UNIT + ART_LIFT + breath * PX, CHIBI.x / CHIBI.w, CHIBI.y / CHIBI.h);
  const mount = mountOf(m);
  const gun = gunSprite(m, equip.skin);
  at(gun, mount.x * 2 * ART_UNIT, mount.y * 2 * ART_UNIT + ART_LIFT, 24 / (mount.length * 2 + 44), 0.5, -0.56);
  layer('nativeFront'); layer('skin'); layer('auraFront');
  if (equip.pet !== 'none') {
    const s = petSheet(equip.pet, 'idle').sheet;
    ctx.drawImage(s.canvas, (f % s.frames) * s.w, 0, s.w, s.h, Math.round(x - 128 / PX - PET.x * PET_K), Math.round(y - 50 / PX + Math.sin(step * 2.4) * 3 - PET.y * PET_K), s.w, s.h);
  }
}
