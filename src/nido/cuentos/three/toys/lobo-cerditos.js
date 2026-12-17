// El lobo de este cuento conserva sus cuatro patas y la silueta de la cola
// incluso cuando mira de frente al lector.
import * as THREE from 'three';
import { mat, ell, part, tube, finish } from './sculpting.js';
import { eyes, sculpt, smile } from './cerditos-shapes.js';

export function buildWolf() {
  const root = new THREE.Group();
  root.userData.viewYaw = 0;
  const coat = mat('#566486', { surface:'fur' });
  const dark = mat('#313958', { surface:'fur' });
  const pearl = mat('#fff1d9', { surface:'fur' });
  const ash = mat('#aab4ce', { surface:'fur' });
  const ink = mat('#211928', {rough:.38});
  const scarf = mat('#d62d37', {surface:'cloth'});

  ell(root,coat,[0,27,-4],[18.2,22.5,18],[-.24,0,0],24);
  ell(root,pearl,[0,26,6.6],[13.8,18.8,9],[-.24,0,0],20);
  for (const s of [-1,1]) {
    const rear = part(root,'leg',-s,[s*13,16,-6]);
    ell(rear,coat,[0,-1,0],[9.4,13,10.1]);
    ell(rear,dark,[s*3,-11,5],[7.35,5,10.3]);
    const fore = part(root,'leg',s,[s*7.6,30,9]);
    ell(fore,coat,[s*2,0,0],[6.2,6.42,6.2]);
    tube(fore,coat,[[s*2,0,0],[s*1.1,-11,1],[0,-23,4]],[6.2,5.05,4.64],{sides:14});
    ell(fore,ash,[0,-24,6],[6.4,5.92,7.8]);
    for (const j of [-1,0,1]) ell(fore,pearl,[j*3.56,-25.9,10-Math.abs(j)],[2.8,4.1,4.48],undefined,10);
  }
  const tail = part(root,'tail',1,[10,15,-14]);
  tube(tail,coat,[[0,0,0],[14,-2,-3],[23,4,3],[24,13,7]],[5.4,8.9,10.6,8.7],{segments:22,sides:16});
  tube(tail,pearl,[[24,11,6],[24,18,8],[20,24,8],[19,31,6]],[8.75,7.2,4.3,.1],{sides:14});
  ell(root,scarf,[0,40,1],[18,6.35,17],[0,0,-.09],24);
  ell(root,scarf,[-12,38,13],[5,5.2,4]);
  for (const z of [.24,.82]) {
    sculpt(root,'tuft',scarf,[-12,38,13],{rotation:[-.12,0,Math.PI-z],scale:[.63,.94,.43],sides:12});
  }

  const head = part(root,'head',1,[0,60,5]);
  head.rotation.set(-.14,0,-.075);
  const mask = new THREE.Color('#fff1dc');
  const velvet = new THREE.Color('#df7d80');
  sculpt(head,'wolf',mat('#fff',{rough:.85}),[0,0,0],{sides:44,
    paint(c,x,y,z) {
      const border = -6 + 6*Math.sin(Math.abs(x)*.065);
      c.copy(coat.color).lerp(mask,THREE.MathUtils.smoothstep(border-y,-1.5,1.5)*THREE.MathUtils.smoothstep(z,-3,10));
    }
  });
  for (const s of [-1,1]) {
    const ear = part(head,'ear',s,[s*13,12,.3]);
    ear.rotation.set(-.13,-s*.25,-s*.16);
    sculpt(ear,'point',mat('#fff'),[0,0,0],{sides:24,scale:[s,1,1],
      paint(c,x,y,z,front) {
        c.copy(dark.color).lerp(velvet,THREE.MathUtils.smoothstep(front,.48,.84)*THREE.MathUtils.smoothstep(y,2,9)*THREE.MathUtils.smoothstep(23-y,0,5));
      }
    });
    for(const [y,z,k,angle,m] of [[-2,2,1.03,1.17,coat],[-7,4,1.04,1.47,ash],[-11,6,.88,1.67,pearl]]) {
      sculpt(head,'tuft',m,[s*16,y,z],{rotation:[0,-s*.22,-s*angle],scale:[s*k,k,1],sides:12});
    }
  }
  for(const [x,y,z,k,a] of [[-5,16,6,.65,.61],[0,17,6,.72,.02],[4,16,6,.51,-.08]]) {
    sculpt(head,'tuft',coat,[x,y,z],{rotation:[-.46,0,a],scale:[k,k,k],sides:12});
  }
  eyes(head,{spread:10,height:3.6,depth:17.42,radius:5.48,iris:'#c47722',wolf:true});
  smile(head,[0,-12.4,20.05],8.2,3.8,.28);
  ell(head,pearl,[0,-7.4,16.75],[12.2,9.85,4.2],undefined,20);
  for(const s of [-1,1]) {
    const cheek = part(head,'jaw',s,[s*5.46,-6.66,19.12]);
    ell(cheek,pearl,[0,0,0],[8.66,6.34,7.88],undefined,20);
    for (const [x,y,z] of [[3,0,7.44],[5.6,-.54,6.04],[3.9,-2.5,6.37]]) {
      ell(cheek,dark,[s*x,y,z],[.57,.56,.34],[0,s*.5,0],8);
    }
  }
  sculpt(head,'nose',ink,[0,-2.55,25.6],{rotation:[1.33,0,0],sides:24});
  ell(head,ash,[-2.1,-.44,29.16],[1.62,.73,.24],[-.31,-.23,.08],10);
  return finish(root,'quadruped',{species:'wolf',legs:4});
}

// El escenario llama después de la pose del cuerpo. Valores absolutos para
// volver al reposo en el mismo fotograma al terminar cada palabra o gesto.
export function poseFace(mouth, brows, cheeks, act, speech, t) {
  const blow = act === 'blow', fear = act === 'shiver' || act === 'run';
  const breath = blow ? .5 + .5*Math.sin(t*5) : 0;
  mouth.scale.set(blow ? .38 : fear ? .52 : 1, blow ? 1.28 : fear ? .91 : 1 + speech*.38, 1);
  mouth.rotation.z = fear ? Math.PI : 0;
  for (const jaw of cheeks) jaw.scale.set(1+breath*.29,1+breath*.16,1+breath*.09);
  for (const brow of brows) {
    const side = brow.userData.brow;
    brow.rotation.z = side*(fear ? -.36 : blow ? .49 : cheeks.length ? .33 : .045) + speech*.11;
  }
}
