import * as THREE from 'three';
import { mat, ell, part, tube, finish } from './sculpting.js';
import { sculpt, eyes, smile } from './cerditos-shapes.js';

export const id = 'cerdito';
export const label = 'Cerdito';

function boater(head, gold, band) {
  const hat = part(head, null, null, [0,16.6,-1.8]);
  hat.rotation.set(-.13,.04,-.115);
  sculpt(hat, 'boater', mat('#f5b741', { rough:.83 }), [0,0,0], { sides: 36 });
  for (const [y, radius, thick, material] of [[1,28.3,.76,gold],[4.1,17.55,1.83,band],[6,17,.5,gold]]) {
    const cord = new THREE.Mesh(new THREE.TorusGeometry(radius,thick,8,40), material);
    cord.rotation.x = Math.PI/2;
    cord.scale.y = .93;
    cord.position.y = y;
    cord.castShadow = true;
    hat.add(cord);
  }
  const daisy = part(hat, null, null, [-11,5.5,13.6]);
  daisy.rotation.y = -.56;
  const petal = mat('#fff9d4');
  for (let i=0; i<7; i++) {
    const a = i*2*Math.PI/7;
    ell(daisy, petal, [-Math.sin(a)*2.3, Math.cos(a)*2.3, 0], [1.24,2.2,.56], [0,0,a], 8);
  }
  ell(daisy, gold, [0,0,.7], [1.78,1.78,.92], undefined, 12);
}

function face(root, kind, pink, gold, red) {
  const pipo = kind === 'paja', lolo = kind === 'madera';
  const head = part(root, 'head', 1, [0,65,1.2]);
  head.rotation.set(-.13,0,pipo ? -.055 : lolo ? .045 : 0);
  const blush = new THREE.Color('#fb6670');
  const base = pink.color;
  sculpt(head, 'pig', mat('#fff', {rough:.73}), [0,0,0], {
    sides: 44,
    paint(c,x,y,z) {
      const r = ((Math.abs(x)-16.4)/5.6)**2 + ((y+6)/4.2)**2;
      c.copy(base).lerp(blush, z>0 ? .9*Math.exp(-r) : 0);
    }
  });
  const earColor = new THREE.Color('#e65e69');
  const spots = mat('#c65450');
  for (const s of [-1,1]) {
    const ear = part(head,'ear',s,[s*15,10.8,-.8]);
    ear.rotation.set(.09, -s*.18, -s*(pipo ? .95 : lolo ? .52 : .3));
    sculpt(ear, 'ear', mat('#fff'), [0,0,0], {
      scale:[s,1,1], sides:20,
      paint(c,x,y,z,front) {
        c.copy(base).lerp(earColor, THREE.MathUtils.smoothstep(front,.53,.88)*THREE.MathUtils.smoothstep(y,0,6)*THREE.MathUtils.smoothstep(17-y,0,4));
      }
    });
    for (const [x,y,z] of [[15,-5.35,18],[17.7,-4.7,16.3],[16.7,-7.1,16.8]]) {
      ell(head,spots,[s*x,y,z],[.5,.47,.25],[0,s*.6,0],8);
    }
  }
  eyes(head, {spread:lolo?11:11.6, height:2.6, depth:18.25, radius:pipo?5.48:5.22, iris:lolo?'#327167':'#994829'});
  sculpt(head, 'snout', mat('#ff8887',{rough:.59}), [0,-4.45,22.4], {rotation:[1.5,0,0], sides:28});
  const nostril = mat('#a5314b');
  for (const s of [-1,1]) {
    ell(head,nostril,[s*3.63,-4.1,27.87],[1.58,2.12,.43],[-.06,s*.13,-s*.09],14);
  }
  smile(head, [0,-12.2,20.3], lolo?6.55:7.35, pipo?3.2:lolo?2.22:2.75, .48);
  if (pipo) boater(head, gold, red);
  else {
    const hair = mat(lolo?'#b3542b':'#854030');
    const curl = part(head,'hair',1,[0,20,7]);
    curl.rotation.y = lolo ? .23 : -.26;
    const sign = lolo ? 1 : -1;
    for (let i=0;i<(lolo ? 2 : 3);i++) {
      const y = 1.5*i, x = i*2.2;
      tube(curl,hair,[[sign*(6-x),-3,1],[sign*(1-x),.35+y,1],
        [sign*(-4-x),.25+y,2],[sign*(-7-x),2.3+y,2],[sign*(-6.5-x),4.1+y,1]],
      [2.8,3.4-i*.48,2.7-i*.4,1.6,.14],{segments:16,sides:10});
    }
  }
}

function overalls(root, denim, gold, seam) {
  ell(root, denim, [0,32.4,12.2],[11.1,8.2,2.4]);
  for (const s of [-1,1]) {
    tube(root,denim,[[s*7.1,35.5,12.8],[s*8.9,43,8.2],[s*9.5,45,-1],[s*7.5,39,-9.8],[s*4,28,-14]],
      [2.18,2.3,2.4,2.3,2.3],{sides:10});
    ell(root,gold,[s*7,36.2,14.1],[1.74,1.74,.79],[0,s*.2,0],12);
  }
  ell(root, seam, [0,26.25,14.24], [6.45,4.65,1.22]);
  tube(root,denim,[[-6,28.6,14.47],[0,28.6,15.4],[6,28.6,14.47]],[.65,.65,.65],{segments:10});
  for (const s of [-1,1]) ell(root,gold,[s*.62,25.4,15.43],[.87,1.44,.34],[0,0,-s*.67],8);
}

function workTool(arm, kind, gold) {
  // Geometry, handle and fingers share the wrist, even on a wave.
  const tool = part(arm,'hand',1,[0,-17.2,6.1]);
  tool.rotation.z = -.55;
  const wood = mat('#be6a33');
  if (kind === 'paja') {
    for (let i=0;i<9;i++) {
      const a=i*2.4, d=i*.45, x=Math.cos(a)*d, z=Math.sin(a)*d;
      tube(tool,i%3 ? gold : mat('#ffde76'),[[x,-7,z],[x*.48,0,z*.48],[x*1.32,10+i%5,z]],[.72,.77,.62],{segments:5,sides:6});
    }
    ell(tool,wood,[0,4.5,0],[3.25,1.25,3.1],undefined,10);
  } else if (kind === 'madera') {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(6.8,23,2.9),wood);
    tool.add(plank);
    for (const x of [-1.9,1.2]) tube(tool,gold,[[x,-10,1.46],[x+.42,5,1.46],[x-.2,11,1.46]],[.1,.22,.07],{segments:8,sides:5});
  } else {
    ell(tool,wood,[0,.5,0],[1.48,7.3,1.48]);
    ell(tool,gold,[0,6.55,0],[1.54,1,1.54],undefined,10);
    const metal=mat('#96b9ce',{rough:.35,metal:.24});
    const blade = new THREE.Mesh(new THREE.ConeGeometry(5.5,11,4),metal);
    blade.position.y=12;
    blade.scale.z=.24;
    tool.add(blade);
  }
}

export function build({ item = null, tools = true } = {}) {
  const root = new THREE.Group();
  const lolo = item === 'madera', tito = item === 'badilejo';
  const pink = mat(lolo?'#ffb994':tito?'#fda190':'#ffac9d',{rough:.7});
  const hoof = mat('#843f42'), gold = mat('#ffa41f'), red = mat('#d63230');
  const denim = mat(lolo?'#134e47':tito?'#234d9c':'#1585bd',{surface:'cloth'});
  const seam = mat(lolo?'#237967':tito?'#3674c0':'#48b8da',{surface:'cloth'});
  const tee = mat(lolo?'#29ad65':tito?'#da2235':'#ffe4a0',{surface:'cloth'});
  const trim = mat(lolo?'#a2eb92':tito?'#ff9182':'#fff3d7');
  if (tito) {
    // Cuadros tejidos, sin descargar imágenes ni compartir estado con otros libros.
    const pixels = new Uint8Array(8*8*4);
    for (let i=0;i<64;i++) {
      const light = Number(i%8<3)+Number(i<24);
      pixels.set([[184,23,36,255],[246,75,72,255],[255,187,150,255]][light], i*4);
    }
    const map = new THREE.DataTexture(pixels,8,8);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = map.needsUpdate = true;
    tee.color.set('#fff');
    tee.map = map;
  }
  sculpt(root,'shirt',tee,[0,0,0]);
  sculpt(root,'dungarees',denim,[0,lolo?-3:0,0]);
  if (lolo) {
    for (const y of [28,32]) {
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(y===28?17.5:17.1,.78,6,28),trim);
      stripe.scale.y=.823;
      stripe.position.y=y; stripe.rotation.x=Math.PI/2;
      root.add(stripe);
    }
    ell(root,gold,[0,42,0],[14,4.3,13]);
    ell(root,gold,[-9.6,39,10.65],[3.6,3.5,2.3]);
    ell(root,gold,[-12,35.6,11],[2.26,5.45,1.45],[0,0,-.54]);
  } else overalls(root,denim,gold,seam);
  face(root,item,pink,gold,red);
  for (const s of [-1,1]) {
    const leg = part(root,'leg',s,[s*8,17,0]);
    ell(leg,pink,[0,-7,0],[5.1,7.4,5.14]);
    ell(leg,denim,[0,-1,0],[7.92,6.4,8.67]);
    ell(leg,seam,[0,-5,0],[7.66,2.02,8.16]);
    ell(leg,hoof,[0,-13,1.75],[6.07,4,7.4]);
    for(const toe of [-1,1]) ell(leg,hoof,[toe*2.55,-13.45,5.65],[3.2,3.47,4.8],undefined,12);
    const arm = part(root,'arm',s,[s*14.65,39,0]);
    arm.rotation.z=s*.38;
    arm.rotation.x=-.29;
    arm.userData.sway=s*.55;
    tube(arm,pink,[[0,0,0],[.8*s,-10,0],[0,-16.5,2]],[4.5,4.14,3.6],{segments:10,sides:12});
    const sleeve = ell(arm,tee,[0,-3,0],[6.65,7.26,6.54]);
    if (tito) {
      const { position, uv } = sleeve.geometry.attributes;
      for (let i=0; i<uv.count; i++) uv.setXY(i,position.getX(i)*.94,position.getY(i));
    }
    ell(arm,trim,[0,-7.25,0],[6.31,2.41,6.35]);
    ell(arm,pink,[0,-17.4,2.7],[4.91,5.29,4.85]);
    ell(arm,pink,[-s*3.04,-15.8,5.26],[2.61,2.85,2.5],undefined,12);
    if (s===1 && tools && item) workTool(arm,item,gold);
  }
  const tail = part(root,'tail',1,[0,21,-13]);
  tube(tail,pink,[[0,0,0],[0,2,-5],[4,5,-6],[7,2,-6],[3,.3,-6],[4,3,-6]],[1.48,1.38,1.22,1.18,1,.48],{segments:25});
  return finish(root,'fantasy',{species:'pig',legs:2});
}
