import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { world, parseDataset, createCatalog } from '../dist/index.js';
import { seed } from '../dist/seed.js';
const sample = {
  id: 't:alpha',
  name: 'Alpha',
  lat: 12,
  lng: 179,
  aliases: ['川'],
  parent: 'JP',
};
const set = (...places) => ({ source: 'test', license: 'CC0', places });
test('249 reference points survive forks', () => {
  assert.equal(seed.length, 249);
  assert.equal(new Set(seed.map((p) => p[0])).size, 249);
  for (const [code] of seed) assert.ok(world.get(code));
  assert.equal(world.search('日本')[0].id, 'JP');
});
test('immutable extension', () => {
  const x = world.extend(set(sample));
  assert.equal(x.size, world.size + 1);
  assert.equal(world.get('t:alpha'), undefined);
  assert.equal(x.search('川', { parent: 'jp' })[0].id, 'T:ALPHA');
  assert.throws(() => {
    x.get('JP').lat = 1;
  });
});
test('seed overwrite opt-in', () => {
  const change = set({ ...sample, id: 'gb' });
  assert.throws(() => world.extend(change), /Duplicate/);
  assert.equal(
    world.extend(change, { onConflict: 'replace' }).get('GB').name,
    'Alpha',
  );
});
test('reject duplicate ids, cycles, broken parents', () => {
  assert.throws(() => world.extend(set(sample, sample)), /Duplicate/);
  assert.throws(
    () => world.extend(set({ ...sample, parent: 't:alpha' })),
    /cycle/,
  );
  assert.throws(() => createCatalog(set(sample)), /Unknown/);
});
test('shape and source validation', () => {
  for (const v of [
    null,
    {},
    set(),
    { ...set(sample), license: '' },
    { ...set(sample), source: '  ' },
    set({ ...sample, lat: 91 }),
    set({ ...sample, lng: NaN }),
    set({ ...sample, aliases: 4 }),
  ])
    assert.throws(() => parseDataset(v));
});
test('antimeridian and distance limit', () => {
  const x = world.extend(set(sample));
  assert.ok(x.nearest(12, -179, { parent: 'JP', maxKm: 225 }));
  assert.equal(x.nearest(12, -179, { parent: 'JP', maxKm: 5 }), undefined);
  assert.throws(() => x.nearest(-91, 42));
});
test('GeoJSON order and templates', () => {
  for (const path of ['sample.json', 'points.geojson']) {
    const d = parseDataset(
      JSON.parse(readFileSync('templates/' + path, 'utf8')),
    );
    assert.equal(d.places[0].lng, -0.1);
  }
});
test('discard unrecognized fields', () => {
  const p = parseDataset(set({ ...sample, comment: 'unused' })).places[0];
  assert.ok(!('comment' in p));
});
test('runtime-only data without seed', () =>
  assert.equal(createCatalog().size, 0));

import { createLocator } from '../dist/areas.js';
test('provided regions return containment and edges', () => {
  const lookup = createLocator([
    {
      properties: 'demo',
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-1, 51],
            [1, 51],
            [0, 52],
            [-1, 51],
          ],
        ],
      },
    },
  ]);
  assert.equal(lookup(51.1, 0)[0].relation, 'inside');
  assert.equal(lookup(51, 0)[0].relation, 'boundary');
  assert.deepEqual(lookup(0, 0), []);
});
