import { world, parseDataset } from 'world-place-points';
const data = parseDataset({
  source: 'Example',
  license: 'CC0-1.0',
  places: [
    {
      id: 'demo:park',
      name: 'River park',
      lat: 51.5,
      lng: -0.1,
      aliases: ['川辺の公園'],
      parent: 'GB',
    },
  ],
});
const local = world.extend(data);
console.log(
  local.search('公園'),
  local.nearest(51.501, -0.11, { parent: 'GB', maxKm: 3 }),
);
console.log(world.get('demo:park')); // undefined
