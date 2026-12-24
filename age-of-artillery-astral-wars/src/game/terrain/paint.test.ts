import { describe, expect, it } from 'vitest';
import { PX } from '../art/pixel';
import { TerrainPainter } from './paint';
import { Terrain, WORLD_H, WORLD_W } from './terrain';

describe('dibujo del terreno', () => {
  it('borra del lienzo lo que la explosión quitó de la colisión', () => {
    const w = WORLD_W / PX;
    const alpha = new Uint8Array(w * (WORLD_H / PX));
    // Lienzo mínimo: solo guarda qué píxeles quedan pintados.
    const ctx = {
      createImageData: (iw: number, ih: number) => ({ width: iw, height: ih, data: new Uint8ClampedArray(iw * ih * 4) }),
      putImageData: (img: { width: number; height: number; data: Uint8ClampedArray }, x0: number, y0: number) => {
        for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) alpha[(y0 + y) * w + x0 + x] = img.data[(y * img.width + x) * 4 + 3];
      },
    } as unknown as CanvasRenderingContext2D;
    const terrain = new Terrain();
    terrain.fillCircle(600, 600, 160);
    const painter = new TerrainPainter(terrain, { grass: [0x88dd55, 0x44aa55], dirt: [0xcc9966, 0xaa7755, 0x885544] });
    painter.paintAll(ctx);
    const at = (x: number, y: number) => alpha[Math.floor(y / PX) * w + Math.floor(x / PX)];
    expect(at(600, 500)).toBe(255);
    terrain.carveCircle(600, 470, 70);
    painter.paint(ctx, 530, 400, 140, 140);
    expect(at(600, 500)).toBe(0);
    expect(at(600, 620)).toBe(255);
  });
});
