type Point = readonly number[];
type Ring = readonly Point[];
type Polygon = readonly Ring[];
/** A minimal GeoJSON feature. Coordinates must be [longitude, latitude] in degrees. */
export interface RegionFeature<T> {
  readonly properties: T;
  readonly geometry:
    | { readonly type: 'Polygon'; readonly coordinates: Polygon }
    | {
        readonly type: 'MultiPolygon';
        readonly coordinates: readonly Polygon[];
      };
}
function checkPoint(lat: number, lng: number) {
  if (
    !Number.isFinite(lat) ||
    Math.abs(lat) > 90 ||
    !Number.isFinite(lng) ||
    Math.abs(lng) > 180
  )
    throw new RangeError('Invalid latitude or longitude');
}
// A ray through a vertex crosses it only once. Report shared borders separately.
function ringTest(
  ring: Ring,
  x: number,
  y: number,
): 'outside' | 'inside' | 'boundary' {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[j]!,
      b = ring[i]!,
      ax = a[0]!,
      ay = a[1]!,
      bx = b[0]!,
      by = b[1]!;
    const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (
      Math.abs(cross) <= 1e-12 &&
      x >= Math.min(ax, bx) &&
      x <= Math.max(ax, bx) &&
      y >= Math.min(ay, by) &&
      y <= Math.max(ay, by)
    )
      return 'boundary';
    if (ay > y !== by > y && cross > 0 === by > ay) inside = !inside;
  }
  return inside ? 'inside' : 'outside';
}
/** Index optional local boundaries once, e.g. municipalities, districts or service areas.
 * Split polygons at the antimeridian before indexing. Holes exclude their interiors.
 * @example
 * const locate = createLocator([{properties:'A',geometry:{type:'Polygon',coordinates:[[[0,0],[1,0],[0,1],[0,0]]]}}])
 * locate(0.1,0.1)
 */
export function createLocator<T>(features: readonly RegionFeature<T>[]) {
  const index = features.flatMap(({ properties, geometry }) => {
    const parts =
      geometry.type === 'Polygon'
        ? [geometry.coordinates]
        : geometry.coordinates;
    return parts.map((rings) => {
      let west = 180,
        east = -180,
        north = -90,
        south = 90;
      if (!rings.length) throw new RangeError('Empty polygon');
      for (const line of rings) {
        if (line.length < 3) throw new RangeError('Invalid ring');
        for (const p of line) {
          const x = p[0]!,
            y = p[1]!;
          checkPoint(y, x);
          west = Math.min(x, west);
          east = Math.max(x, east);
          north = Math.max(y, north);
          south = Math.min(y, south);
        }
      }
      return { west, east, north, south, rings, properties };
    });
  });
  return (lat: number, lng: number) => {
    checkPoint(lat, lng);
    const hits = new Map<T, 'inside' | 'boundary'>();
    for (const { west, east, north, south, rings, properties } of index) {
      if (lng < west || lng > east || lat < south || lat > north) continue;
      let result = ringTest(rings[0]!, lng, lat);
      if (result === 'outside') continue;
      for (let i = 1; i < rings.length; i++) {
        const hole = ringTest(rings[i]!, lng, lat);
        if (hole === 'inside') {
          result = 'outside';
          break;
        }
        if (hole === 'boundary') result = 'boundary';
      }
      if (result !== 'outside' && hits.get(properties) !== 'inside')
        hits.set(properties, result);
    }
    return Array.from(hits, ([properties, relation]) => ({
      properties,
      relation,
    }));
  };
}
