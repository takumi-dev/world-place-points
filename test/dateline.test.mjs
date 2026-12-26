
import { createLocator } from '../dist/areas.js';
import { strict as assert } from 'node:assert';
import test from 'node:test';
const box = (a,b) => [[a,-18],[b,-18],[b,-16],[a,-16],[a,-18]];
const locate = createLocator([{
  properties: 'Pacific',
  geometry: {type:'MultiPolygon', coordinates:[[box(179,180)],[box(-180,-179)]]},
}]);
test('split antimeridian polygons cover both sides without Greenwich', () => {
  for (const x of [179.5,-179.5])
    assert.deepEqual(locate(-17,x), [{properties:'Pacific',relation:'inside'}]);
  for (const x of [0,178,-178]) assert.deepEqual(locate(-17,x), []);
});
test('the artificial seam is reported as a boundary on either side', () => {
  for (const x of [180,-180]) assert.deepEqual(locate(-17,x), [{properties:'Pacific',relation:'boundary'}]);
});
