// Use the exact, unmerged meshes, materials and pivots of the web figures.
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildToy } from '../../src/nido/cuentos/three/toys/index.js';

const array = data => Array.from(data, v => +v.toFixed(6));
function describe(obj) {
  const tag = Object.keys(obj.userData).find(k => k !== 'sculpted');
  const name = tag ? tag + (obj.userData[tag] < 0 ? '.L' : '.R') : obj.name || obj.geometry?.type || 'Grupo';
  obj.updateMatrix();
  const result = { name, matrix: obj.matrix.toArray(), children: obj.children.map(describe) };
  if (obj.isMesh) {
    const { index, attributes } = obj.geometry;
    const { color, roughness, metalness, emissive, emissiveIntensity } = obj.material;
    result.mesh = {
      positions: array(attributes.position.array),
      indices: index ? [...index.array] : [...Array(attributes.position.count).keys()],
      plaid: obj.material.map?.isDataTexture ? array(attributes.uv.array) : null,
      rgb: attributes.color ? array(attributes.color.array) : null,
      material: [color.toArray(), roughness, metalness, emissive.toArray(), emissiveIntensity],
    };
  }
  return result;
}
const actors = {};
for (const id of ['pipo','lolo','tito','lobo']) {
  actors[id] = describe(buildToy(id, { bookId:'cerditos', bake:false }));
}
mkdirSync('tmp/nido', { recursive:true });
writeFileSync('tmp/nido/reparto.json', JSON.stringify(actors));
