import { describe,expect,it } from 'vitest';
import { createProjectile, simulateShot, stepProjectile } from '../ballistics/engine';
import { getProjectile } from '../data/projectiles';
import { MAPS } from '../data/maps';
import { buildTerrain } from '../terrain/terrain';
import { applyField } from './field';
import { shotRank } from '../combat/shot-rank';
import { aimDragAxis, relativeTouchAim } from '../combat/aim-input';

const sample = MAPS.filter(m=>m.zone);
const zero={strength:0,dir:0,gust:1};

describe('arenas y fenómenos',()=>{
  it('tiene cinco zonas funcionales y puntos de salida apoyados',()=>{
    expect(sample.map(m=>m.zone?.kind)).toEqual(['tornado','thunder','laser','solar','lunar']);
    for(const m of sample){
      const level=buildTerrain(m,42);
      expect(level.spawnPoints).toHaveLength(4);
      for(const p of level.spawnPoints) expect(level.terrain.topYAt(p.x)).not.toBeNull();
    }
  });
  it('activa cada fenómeno una sola vez, sin mutar los proyectiles base',()=>{
    const cfg=getProjectile('plasma');
    const normal=cfg.damage;
    for(const map of sample){
      const z=map.zone!;
      const p=createProjectile(z.x,z.top+40,190,-30,cfg,'hero',0,'s1');
      expect(applyField(z,p)).toBe(true);
      const after=[p.vx,p.vy,p.config.damage,p.config.gravityScale,p.config.carveRadius,p.config.status];
      expect(after).not.toEqual([190,-30,normal,cfg.gravityScale,cfg.carveRadius,cfg.status]);
      expect(applyField(z,p)).toBe(false);
      expect([p.vx,p.vy,p.config.damage,p.config.gravityScale,p.config.carveRadius,p.config.status]).toEqual(after);
      expect(cfg.damage).toBe(normal);
    }
  });
  it('la simulación de la guía y la del impacto atraviesan el mismo fenómeno',()=>{
    const z=sample.find(m=>m.zone?.kind==='tornado')!.zone!;
    const spec={x:z.x,y:z.top+160,angle:38,power:46,facing:1 as const,config:getProjectile('plasma'),wind:zero,
      gravity:1150,solid:(_x:number,y:number)=>y>690};
    const a=simulateShot(spec);
    const b=simulateShot({...spec,field:z});
    expect(b.events.some(e=>e.type==='field')).toBe(true);
    expect(a.impact).not.toEqual(b.impact);
  });
});

describe('lectura del tiro',()=>{
  it('distingue los cuatro rangos y reserva Súper tiro para un directo a 78°+',()=>{
    expect([15,35,56,70,82].map(a=>shotRank(a).label)).toEqual(['Bajo','Medio','Alto','Ultra alto','Ultra alto']);
    expect(shotRank(82,true)).toEqual({label:'Súper tiro',damage:.15});
    const p=createProjectile(400,400,50,0,{...getProjectile('plasma'),pierce:0},'pilot',0,'s1');
    const out=stepProjectile(p,{solid:()=>false,windAccel:()=>({x:0,y:0}),gravity:()=>0,mobileAt:()=>({id:'target',x:400,y:400})});
    expect(out.find(e=>e.type==='explosion')).toMatchObject({directTargetId:'target'});
  });
  it('un gesto vertical no modifica potencia ni uno horizontal el ángulo',()=>{
    const start={angle:42,power:61};const limits={angleMin:10,angleMax:85};
    expect(aimDragAxis({x:5,y:6})).toBeNull();
    expect(aimDragAxis({x:11,y:34})).toBe('angle');
    expect(aimDragAxis({x:34,y:11})).toBe('power');
    expect(relativeTouchAim(start,{x:30,y:-70},limits,'angle').power).toBe(61);
    expect(relativeTouchAim(start,{x:70,y:-30},limits,'power').angle).toBe(42);
  });
});
