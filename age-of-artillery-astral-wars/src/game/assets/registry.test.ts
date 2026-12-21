import { describe, expect, it } from 'vitest';
import { validateRegistry } from './registry';
const empty = () => ({version:1,mobiles:{},pilots:{},maps:{},projectiles:{},effects:{},audio:{}});
const sheet = { file:'assets/mobiles/drakonyx/sheet.webp',frameWidth:256,frameHeight:256,frameCount:10,pivotX:.5,pivotY:.9,worldHeight:105,clips:{idle:{start:0,end:5,fps:10,loop:true},shot1:{start:6,end:9,fps:15}} };
describe('recursos del juego',()=>{
  it('acepta un atlas con anclaje, animaciones y autoría documentada',()=>{
    expect(validateRegistry({...empty(),mobiles:{drakonyx:{sheet,credit:'Hioshi'}}}).mobiles.drakonyx.sheet).toEqual(sheet);
  });
  it('no acepta rutas externas o que escapen de assets',()=>{
    for(const portrait of ['https://remote.test/a.png','assets/../../a.png','assets/pilots/foo.svg']) {
      expect(()=>validateRegistry({...empty(),pilots:{raven:{portrait,credit:'Autor'}}})).toThrow();
    }
  });
  it('rechaza rangos de cuadros inválidos y atlas demasiado pesados',()=>{
    for(const invalid of [{...sheet,frameCount:4},{...sheet,frameWidth:1024,frameHeight:1024}]) {
      expect(()=>validateRegistry({...empty(),mobiles:{drakonyx:{sheet:invalid,credit:'Hioshi'}}})).toThrow();
    }
  });
});
