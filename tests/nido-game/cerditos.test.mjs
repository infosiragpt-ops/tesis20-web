import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { NARRATED_BOOKS } from '../../src/nido/cuentos/cuentos-data.js';
import { buildToy } from '../../src/nido/cuentos/three/toys/index.js';
import { releaseResources } from '../../src/nido/cuentos/three/toys/bake.js';
import { poseFace } from '../../src/nido/cuentos/three/toys/lobo-cerditos.js';

const book = NARRATED_BOOKS.find(b => b.id === 'cerditos');
const make = (id, tools = true) => buildToy(id, { bookId: book.id, tools });
function parts(toy, tag) {
  const result = [];
  toy.traverse(o => { if (o.userData[tag]) result.push(o); });
  return result;
}

test('El reparto conserva ojos, gestos y articulaciones al optimizar las diez páginas', () => {
  const cost = {};
  assert.equal(book.pages.length, 10);
  for (const id of new Set(book.pages.flatMap(page => page.cast))) {
    const toy = make(id);
    for (const [tag, n] of Object.entries({ head: 1, ear: 2, mouth: 1, brow: 2, eye: 2, leg: id === 'lobo' ? 4 : 2 })) {
      const pivots = parts(toy, tag);
      assert.equal(pivots.length, n, id + ' ' + tag);
      assert.ok(pivots.every(pivot => pivot.children.length > 0));
    }
    const size = new Box3().setFromObject(toy, true).getSize(new Vector3());
    assert.ok(size.x < .32 && size.y > .24 && size.y <= .301, id);
    let draws = 0, triangles = 0;
    toy.traverse(mesh => {
      if (!mesh.isMesh) return;
      draws++;
      triangles += (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3;
    });
    assert.ok(draws <= 60 && triangles <= 40000, id);
    cost[id] = triangles;
    releaseResources(toy);
  }
  for (const page of book.pages) {
    assert.ok(page.cast.reduce((sum, id) => sum + cost[id], 0) <= 110000, page.t);
  }
});

test('Las herramientas siguen el brazo y se pueden retirar para la bienvenida', () => {
  for (const id of ['pipo', 'lolo', 'tito']) {
    const builder = make(id), greeting = make(id, false);
    const [hand] = parts(builder, 'hand');
    assert.ok(hand.parent.userData.arm);
    assert.ok(hand.children.length);
    assert.equal(parts(greeting, 'hand').length, 0);
    assert.equal(parts(greeting, 'arm').length, 2);
    releaseResources(builder);
    releaseResources(greeting);
  }
});

test('El lobo de los cerditos infla las mejillas, habla y vuelve al reposo', () => {
  const wolf = make('lobo'), other = buildToy('lobo', { bookId: 'caperucita' });
  const [mouth] = parts(wolf, 'mouth'), cheeks = parts(wolf, 'jaw'), brows = parts(wolf, 'brow');
  assert.equal(cheeks.length, 2);
  assert.equal(parts(other, 'jaw').length, 0);
  const pose = (act, speech = 0) => poseFace(mouth, brows, cheeks, act, speech, Math.PI / 10);
  const rest = brows.map(b => b.rotation.z);
  pose('blow');
  assert.ok(cheeks.every(c => c.scale.x > 1.2) && mouth.scale.x < .5);
  pose('run');
  assert.ok(cheeks.every(c => c.scale.x === 1) && mouth.rotation.z === Math.PI);
  pose(null, 1);
  assert.ok(mouth.scale.y > 1);
  pose(null);
  assert.deepEqual(mouth.scale.toArray(), [1,1,1]);
  assert.equal(mouth.rotation.z, 0);
  assert.deepEqual(brows.map(b => b.rotation.z), rest);
  releaseResources(wolf);
  releaseResources(other);
});

test('Cambiar de página libera la tela de Tito sin afectar su figura de la mesa', () => {
  const maps = [make('tito'), make('tito', false)].map(toy => {
    let texture;
    toy.traverse(m => { if (m.material?.map?.isDataTexture) texture = m.material.map; });
    const entry = { toy, texture, disposed: 0 };
    texture.addEventListener('dispose', () => entry.disposed++);
    return entry;
  });
  assert.notEqual(maps[0].texture, maps[1].texture);
  releaseResources(maps[0].toy);
  assert.deepEqual(maps.map(m => m.disposed), [1,0]);
  releaseResources(maps[1].toy);
  assert.deepEqual(maps.map(m => m.disposed), [1,1]);
});
