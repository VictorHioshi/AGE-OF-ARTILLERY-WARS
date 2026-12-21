import { writeFileSync } from 'node:fs';
import { simulateShot } from '../src/game/ballistics/engine';
import { PROJECTILES } from '../src/game/data/projectiles';
import { MAPS } from '../src/game/data/maps';

const ground = (y: number) => y >= 900 && y <= 1080;

function range(angle: number, power: number, wind: { strength: number; dir: number }, gravity = 1150, config = PROJECTILES.standard) {
  const r = simulateShot({
    x: 160, y: 860, angle, power, facing: 1, config,
    wind: { ...wind, gust: 1 }, gravity,
    solid: (x, y) => ground(y), collect: false, maxSteps: 2400,
  });
  return r.distance;
}

const powers = [40, 60, 80, 100];
const angles = [10, 20, 30, 45, 60, 75, 85];

let md = '# Tablas de calibración generadas por el motor\n\n';
md += '> Generadas automáticamente por `npm run calibrate` (scripts/calibrate.ts).\n';
md += '> Todas las distancias son píxeles del mundo de referencia (1920×1080).\n';
md += '> Origen del disparo: x=160, y=860; suelo plano en y=900.\n\n';

md += '## Alcance sin viento (g = 1150 px/s²)\n\n';
md += '| Ángulo | ' + powers.map((p) => `Potencia ${p}`).join(' | ') + ' |\n';
md += '|---|' + powers.map(() => '---').join('|') + '|\n';
for (const a of angles) {
  md += `| ${a}° | ${powers.map((p) => Math.round(range(a, p, { strength: 0, dir: 0 })).toLocaleString('es-CO')).join(' | ')} |\n`;
}

md += '\n## Alcance a 45° con viento horizontal (potencia 80)\n\n';
md += '| Viento | A favor (dir 0°) | Sin viento | En contra (dir 180°) |\n|---|---|---|---|\n';
for (const w of [0, 5, 10, 15, 20, 25, 30]) {
  const favor = Math.round(range(45, 80, { strength: w, dir: 0 }));
  const contra = Math.round(range(45, 80, { strength: w, dir: 180 }));
  const base = Math.round(range(45, 80, { strength: 0, dir: 0 }));
  md += `| ${w} | ${favor} | ${base} | ${contra} |\n`;
}

md += '\n## Deriva con viento cruzado a 90° (potencia 80, ángulo 45°)\n\n';
md += '| Proyectil | Sensibilidad | Alcance sin viento | Alcance con viento 25 a 90° | Diferencia |\n|---|---|---|---|---|\n';
for (const id of ['heavy', 'standard', 'light', 'plasma']) {
  const p = PROJECTILES[id];
  const base = Math.round(range(45, 80, { strength: 0, dir: 0 }, 1150, p));
  const wind = Math.round(range(45, 80, { strength: 25, dir: 90 }, 1150, p));
  md += `| ${p.name} | ${p.windSensitivity} | ${base} | ${wind} | ${Math.abs(wind - base)} |\n`;
}

md += '\n## Gravedad de los mapas (45°, potencia 100, sin viento)\n\n';
md += '| Mapa | Gravedad | Alcance simulado |\n|---|---|---|\n';
for (const m of MAPS) {
  md += `| ${m.name} | ${m.gravity} | ${Math.round(range(45, 100, { strength: 0, dir: 0 }, m.gravity))} |\n`;
}

md += '\n## Tiempo de vuelo y altura máxima (sin viento)\n\n';
md += '| Ángulo | Potencia | Tiempo (s) | Altura máxima (px) |\n|---|---|---|---|\n';
for (const a of [15, 30, 45, 60, 75, 85]) {
  const r = simulateShot({
    x: 160, y: 860, angle: a, power: 100, facing: 1, config: PROJECTILES.standard,
    wind: { strength: 0, dir: 0, gust: 1 }, gravity: 1150,
    solid: (x, y) => ground(y), collect: false, maxSteps: 2400,
  });
  md += `| ${a}° | 100 | ${r.flightTime.toFixed(2)} | ${Math.round(860 - r.apexY)} |\n`;
}

md += '\n## Constantes del motor\n\n';
md += '| Constante | Valor | Unidad |\n|---|---|---|\n';
md += '| Paso fijo | 1/240 | s |\n';
md += '| Velocidad por punto de potencia | 15 | px/s |\n';
md += '| Escala de aceleración del viento | 42 | px/s² por unidad |\n';
md += '| Restitución de rebote | 0.58 | — |\n';
md += '| Submuestreo máximo | 3 | px |\n';
md += '| Radio de mobile | 26 | px |\n';

writeFileSync(new URL('../docs/CALIBRATION_TABLES.md', import.meta.url), md);
console.log('docs/CALIBRATION_TABLES.md generado');
console.log(md.split('\n').slice(0, 8).join('\n'));
