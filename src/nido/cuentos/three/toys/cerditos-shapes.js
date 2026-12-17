// Los anillos de Blender se reconstruyen una vez por pieza. Eje Y arriba,
// Z hacia el lector. La cara se pinta por vértice, sin mapas externos.
import * as THREE from 'three';
import { mat, part, ell, tube } from './sculpting.js';
import { profiles } from './cerditos-profiles.js';

export function sculpt(parent, name, material, at, { scale = [1,1,1], rotation = [0,0,0], sides = 24, paint } = {}) {
  const rings = profiles[name];
  const positions = [], uv = [], indices = [], colors = [];
  const rgb = new THREE.Color();
  for (let i = 0; i < rings.length; i++) {
    const [h, a, b, dx = 0, dz = 0] = rings[i];
    const pole = !a && !b;
    const offset = positions.length / 3;
    for (let j = 0; j < (pole ? 1 : sides); j++) {
      const angle = j * 2 * Math.PI / sides;
      const x = (dx + a * Math.sin(angle)) / 100;
      const y = h / 100, z = (dz + b * Math.cos(angle)) / 100;
      positions.push(x, y, z);
      uv.push(x / 10, y / 10);
      if (paint) {
        paint(rgb, x, y, z, Math.cos(angle));
        colors.push(rgb.r, rgb.g, rgb.b);
      }
    }
    if (!i) continue;
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides;
      const prev = offset - sides;
      if (i === 1) indices.push(0, offset + k, offset + j);
      else if (pole) indices.push(prev + j, prev + k, offset);
      else indices.push(prev + j, prev + k, offset + j, prev + k, offset + k, offset + j);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  if (paint) {
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    material.vertexColors = true;
  }
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(...at);
  mesh.scale.set(...scale);
  mesh.rotation.set(...rotation);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const liner = '#341e29';
export function eyes(head, { spread, height, depth, radius, iris, wolf = false }) {
  const white = mat('#fffbef', { rough: .36 });
  const dark = mat(wolf ? '#231c31' : liner, { rough: .55 });
  const brown = mat(iris, { rough: .33 });
  const pupil = mat('#1b1020', { rough: .3 });
  const shine = mat('#ffffff', { rough: .2, emissive: '#ffffff', emissiveIntensity: .95 });
  const brows = mat(wolf ? '#251d30' : '#7d3731');
  for (const s of [-1, 1]) {
    const eye = part(head, 'eye', s, [s * spread, height, depth]);
    eye.rotation.y = s * .32;
    eye.rotation.x = -.13;
    eye.scale.setScalar(radius);
    ell(eye, white, [0,0,0], [1,1.11,.59], undefined, 20);
    // Iris, pupila, reflejo principal y punto de luz viajan al parpadear.
    const x = -s * .105;
    ell(eye, brown, [x,-.015,.4], [.79,.915,.34]);
    ell(eye, pupil, [x,.092,.565], [.66,.737,.26]);
    ell(eye, shine, [x-.26,.39,.802], [.212,.21,.096], undefined, 10);
    ell(eye, shine, [x+.285,-.24,.777], [.098,.10,.049], undefined, 8);
    tube(eye, dark, [[-s*.86,.39,.05],[0,1.08,.06],[s*.79,.68,.06],[s*1.02,.08,.03]],
      [.025,.094,.084,.01], { segments: 12, sides: 6 });
    const brow = part(head, 'brow', s, [s*spread, height+radius*1.34, depth-2]);
    brow.rotation.y = s*.35;
    brow.rotation.x = -.4;
    brow.rotation.z = wolf ? s*.33 : s*.045;
    tube(brow, brows, [[-s*3.8,-.05,0],[-s*1,1.24,.38],[s*1.6,1.26,.22],[s*4,-.18,-.5]],
      wolf ? [.63,1.25,1,.14] : [.27,.8,.72,.10], { segments: 12 });
  }
}

// La comisura sube en los extremos, y la sonrisa sigue la curva del mentón.
export function smile(head, at, width, height, tilt) {
  const mouth = part(head, 'mouth', 1, at);
  mouth.rotation.x = tilt;
  const lip = mat('#5d172b', { rough: .84 });
  const curve = (x) => height * (.94*x*x - .18);
  function patch(color, size, y, z, lift) {
    const shape = ell(mouth, color, [0,y,z], [1,1,1], undefined, 20);
    const p = shape.geometry.attributes.position;
    for (let i=0; i<p.count; i++) {
      const x = p.getX(i);
      p.setXYZ(i, x*size, p.getY(i)*lift + curve(x*size/width), p.getZ(i)*.68 - 1.65*(x*size/width)**2);
    }
    shape.geometry.computeVertexNormals();
  }
  patch(lip, width, 0, 0, height);
  patch(mat('#fc7582'), width*.56, -height*.61, .52, height*.38);
  return mouth;
}
