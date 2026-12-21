import { useEffect, useMemo, useRef, useState } from 'react';
import { PROJECTILES, getProjectile } from '../../game/data/projectiles';
import { simulateShot, MOBILE_RADIUS } from '../../game/ballistics/engine';
import type { Vec2 } from '../../game/types';

const PROJECTILE_IDS = ['standard', 'heavy', 'light', 'explosive', 'bounce', 'gravity', 'plasma', 'piercing', 'cluster', 'mine'];
const ANGLES = [15, 30, 45, 60, 75];
const POWERS = [40, 60, 80, 100];

export default function Lab() {
  const [angle, setAngle] = useState(45);
  const [facing, setFacing] = useState<1 | -1>(1);
  const originX = facing === 1 ? 160 : 1760;
  const [power, setPower] = useState(70);
  const [windStrength, setWindStrength] = useState(8);
  const [windDir, setWindDir] = useState(0);
  const [gravity, setGravity] = useState(1150);
  const [sens, setSens] = useState(1);
  const [distance, setDistance] = useState(1400);
  const [height, setHeight] = useState(760);
  const targetX = facing === 1 ? distance : 1920 - distance;
  const [pid, setPid] = useState('standard');
  const [reference, setReference] = useState<{ points: Vec2[]; impact: Vec2 | null } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const base = getProjectile(pid);
  const config = { ...base, windSensitivity: base.windSensitivity * sens };
  const groundY = 800;

  const solid = (x: number, y: number) => y >= groundY && y <= 1080;

  const result = useMemo(() => {
    const cfg = { ...getProjectile(pid), windSensitivity: getProjectile(pid).windSensitivity * sens };
    return simulateShot({
      x: originX, y: groundY - 40, angle, power, facing, config: cfg,
      wind: { strength: windStrength, dir: windDir, gust: 1 },
      gravity, solid, collect: true, maxSteps: 2200,
      mobileAt: (x, y, radius) => Math.hypot(x-targetX,y-height) <= MOBILE_RADIUS+radius
        ? { id: 'laboratorio', x: targetX, y: height } : null,
    });
  }, [angle, power, windStrength, windDir, gravity, sens, pid, originX, facing, targetX, height]);

  const table = useMemo(() => {
    const cfg = { ...getProjectile(pid), windSensitivity: getProjectile(pid).windSensitivity * sens };
    const rows: Array<{ angle: number; cells: Array<{ power: number; distance: number | null }> }> = [];
    for (const a of ANGLES) {
      const cells = POWERS.map((p) => {
        const r = simulateShot({
          x: originX, y: groundY - 40, angle: a, power: p, facing, config: cfg,
          wind: { strength: windStrength, dir: windDir, gust: 1 },
          gravity, solid, collect: false, maxSteps: 1500,
        });
        return { power: p, distance: r.impact ? Math.abs(r.impact.x-originX) : null };
      });
      rows.push({ angle: a, cells });
    }
    return rows;
  }, [windStrength, windDir, gravity, sens, pid, originX, facing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    const scale = W / 1920;
    const toScreen = (x: number, y: number) => ({ x: x * scale, y: y * scale });
    ctx.clearRect(0, 0, W, H);

    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#0a0718');
    grad.addColorStop(0.7, '#1b1035');
    grad.addColorStop(1, '#241631');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Terreno
    const gy = groundY * scale;
    ctx.fillStyle = '#3b2a4a';
    ctx.fillRect(0, gy, W, H - gy);
    ctx.fillStyle = '#f7a8c4';
    ctx.fillRect(0, gy, W, 3);

    // Cuadrícula
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 100 * scale) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 100 * scale) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Referencia
    if (reference) {
      ctx.strokeStyle = 'rgba(154,163,177,0.7)';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      reference.points.forEach((p, i) => {
        const s = toScreen(p.x, p.y);
        if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Trayectoria
    ctx.strokeStyle = '#9bf6ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    result.points.forEach((p, i) => {
      const s = toScreen(p.x, p.y);
      if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
    });
    ctx.stroke();

    // Objetivo
    const target = toScreen(targetX, height);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(target.x, target.y, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(target.x - 18, target.y); ctx.lineTo(target.x + 18, target.y);
    ctx.moveTo(target.x, target.y - 18); ctx.lineTo(target.x, target.y + 18);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.font = `${12 * scale + 8}px Arial`;
    ctx.fillText('OBJETIVO', target.x - 30, target.y - 20);

    // Impacto
    if (result.impact) {
      const imp = toScreen(result.impact.x, result.impact.y);
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.arc(imp.x, imp.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ápice
    const apex = toScreen(originX + facing * (result.distance / 2), result.apexY);
    ctx.strokeStyle = 'rgba(255,209,102,0.5)';
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(0, apex.y); ctx.lineTo(W, apex.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Origen
    const origin = toScreen(originX, groundY - 40);
    ctx.fillStyle = '#69db7c';
    ctx.beginPath(); ctx.arc(origin.x, origin.y, 6, 0, Math.PI * 2); ctx.fill();

    // Texto
    ctx.fillStyle = '#f8f5ec';
    ctx.font = `${10 * scale + 8}px Arial`;
    ctx.fillText(`Ángulo ${angle}° · Potencia ${power} · Viento ${windStrength} / ${windDir}°`, 16, 26);
  }, [result, reference, angle, power, windStrength, windDir, targetX, height, facing, originX]);

  const saveReference = () => {
    setReference({ points: result.points, impact: result.impact });
  };

  const delta = reference?.impact && result.impact
    ? Math.round(Math.hypot(result.impact.x - reference.impact.x, result.impact.y - reference.impact.y))
    : null;

  return (
    <div className="lab">
      <section className="panel lab-canvas-panel">
        <div className="lab-canvas-head">
          <h2>Laboratorio balístico</h2>
          <p className="muted">
            Entrena con el mismo motor del combate, sobre suelo plano. El blanco del laboratorio sí detiene los proyectiles.
            Guarda una referencia para comparar ajustes.
          </p>
        </div>
        <canvas ref={canvasRef} width={960} height={540} className="lab-canvas" />
        <div className="lab-stats">
          <div><span>Alcance</span><strong>{result.impact ? `${Math.round(Math.abs(result.impact.x-originX))} px` : 'fuera'}</strong></div>
          <div><span>Altura máx.</span><strong>{Math.round(800 - result.apexY)} px</strong></div>
          <div><span>Tiempo de vuelo</span><strong>{result.flightTime.toFixed(2)} s</strong></div>
          <div><span>Impacto</span><strong>{result.impact ? `${Math.round(result.impact.x)}, ${Math.round(result.impact.y)}` : 'fuera'}</strong></div>
          <div><span>Rebotes</span><strong>{result.bounces}</strong></div>
          <div><span>Daño base</span><strong>{config.damage}</strong></div>
          <div><span>Radio</span><strong>{config.explosionRadius}</strong></div>
          <div><span>Diferencia vs referencia</span><strong>{delta === null ? '—' : `${delta} px`}</strong></div>
        </div>
        <div className="result-actions">
          <button className="btn" onClick={saveReference}>Guardar trayectoria de referencia</button>
          <button className="btn" onClick={() => setReference(null)}>Limpiar referencia</button>
        </div>
      </section>

      <section className="panel lab-controls">
        <h3>Parámetros</h3>
        <label>Orientación
          <select value={facing} onChange={(e) => setFacing(e.target.value === '-1' ? -1 : 1)}>
            <option value="1">Derecha</option><option value="-1">Izquierda (tiro invertido)</option>
          </select>
        </label>
        <label>Ángulo: {angle}°
          <input type="range" min="0" max="90" value={angle} onChange={(e) => setAngle(Number(e.target.value))} />
        </label>
        <label>Potencia: {power}%
          <input type="range" min="5" max="100" value={power} onChange={(e) => setPower(Number(e.target.value))} />
        </label>
        <label>Viento: {windStrength} (0–30)
          <input type="range" min="0" max="30" value={windStrength} onChange={(e) => setWindStrength(Number(e.target.value))} />
        </label>
        <label>Dirección del viento: {windDir}°
          <input type="range" min="0" max="359" value={windDir} onChange={(e) => setWindDir(Number(e.target.value))} />
        </label>
        <label>Gravedad: {gravity}
          <input type="range" min="700" max="1600" step="10" value={gravity} onChange={(e) => setGravity(Number(e.target.value))} />
        </label>
        <label>Sensibilidad al viento: ×{sens.toFixed(2)}
          <input type="range" min="0.5" max="2" step="0.05" value={sens} onChange={(e) => setSens(Number(e.target.value))} />
        </label>
        <label>Proyectil
          <select value={pid} onChange={(e) => setPid(e.target.value)}>
            {PROJECTILE_IDS.map((id) => <option key={id} value={id}>{PROJECTILES[id].name}</option>)}
          </select>
        </label>
        <label>Distancia al objetivo: {distance} px
          <input type="range" min="600" max="1700" step="10" value={distance} onChange={(e) => setDistance(Number(e.target.value))} />
        </label>
        <label>Altura del objetivo: {height} px
          <input type="range" min="300" max="760" step="10" value={height} onChange={(e) => setHeight(Number(e.target.value))} />
        </label>
      </section>

      <section className="panel lab-table">
        <h3>Tabla de referencia generada por el motor</h3>
        <p className="muted">Alcance en píxeles para el viento y gravedad actuales (simulación, no fórmula cerrada).</p>
        <table>
          <thead>
            <tr>
              <th>Ángulo</th>
              {POWERS.map((p) => <th key={p}>Potencia {p}</th>)}
            </tr>
          </thead>
          <tbody>
            {table.map((row) => (
              <tr key={row.angle}>
                <td>{row.angle}°</td>
                {row.cells.map((c) => <td key={c.power}>{c.distance === null ? '—' : Math.round(c.distance)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
