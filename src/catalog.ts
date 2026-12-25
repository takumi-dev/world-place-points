/** Coordinates in decimal degrees. Use a stable, namespaced ID for extensions. */
export interface PointRecord {
  readonly id: string;
  readonly name: string;
  readonly lat: number;
  readonly lng: number;
  readonly aliases?: readonly string[];
  readonly parent?: string;
}
/** Each dataset carries its own provenance. */
export interface Dataset {
  readonly source: string;
  readonly license: string;
  readonly places: readonly PointRecord[];
}
export interface Place extends PointRecord {
  readonly source: string;
  readonly license: string;
}
const norm = (s: string) => s.normalize('NFKC').trim().toLowerCase();
function line(v: unknown, label: string): string {
  if (typeof v !== 'string' || !v.trim() || /[\u0000-\u001f]/u.test(v))
    throw new TypeError('Missing or invalid ' + label);
  return v.trim();
}
function coordinates(lat: unknown, lng: unknown) {
  if (
    typeof lat !== 'number' ||
    typeof lng !== 'number' ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  )
    throw new RangeError('Invalid latitude or longitude');
}
function row(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new TypeError('Expected a JSON object');
  return value as Record<string, unknown>;
}
function point(v: unknown): PointRecord {
  const p = row(v);
  const id = line(p.id, 'id').toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9._:-]{0,95}$/.test(id))
    throw new TypeError('Invalid id ' + id);
  coordinates(p.lat, p.lng);
  const names = p.aliases ?? [];
  if (!Array.isArray(names)) throw new TypeError('Expected aliases array');
  return Object.freeze({
    id,
    name: line(p.name, 'name'),
    lat: p.lat as number,
    lng: p.lng as number,
    aliases: Object.freeze(names.map((a: unknown) => line(a, 'alias'))),
    ...(p.parent === undefined
      ? {}
      : { parent: line(p.parent, 'parent').toUpperCase() }),
  });
}
/** Validate plain JSON or GeoJSON points. Only documented properties are retained.
 * @example
 * const dataset = parseDataset(JSON.parse(text))
 */
export function parseDataset(input: unknown): Dataset {
  const o = row(input);
  const source = line(o.source, 'source'),
    license = line(o.license, 'license');
  let places: PointRecord[];
  if (o.type === 'FeatureCollection' && Array.isArray(o.features)) {
    places = o.features.map((feature: unknown) => {
      const f = row(feature),
        g = row(f.geometry);
      if (
        f.type !== 'Feature' ||
        g.type !== 'Point' ||
        !Array.isArray(g.coordinates) ||
        g.coordinates.length < 2
      )
        throw new TypeError('Expected GeoJSON Point');
      return point({
        ...row(f.properties),
        lng: g.coordinates[0],
        lat: g.coordinates[1],
      });
    });
  } else if (o.type === undefined && Array.isArray(o.places))
    places = o.places.map(point);
  else throw new TypeError('Expected places or a GeoJSON FeatureCollection');
  if (!places.length) throw new RangeError('Empty dataset');
  return Object.freeze({ source, license, places: Object.freeze(places) });
}
export interface Catalog {
  readonly size: number;
  get(id: string): Place | undefined;
  search(text: string, filter?: { parent?: string; limit?: number }): Place[];
  /** Closest reference point by great-circle distance. Does not infer boundaries. */
  nearest(
    lat: number,
    lng: number,
    filter?: { parent?: string; maxKm?: number },
  ): { place: Place; distanceKm: number } | undefined;
  /** Return a new catalog. Conflicting IDs fail unless replacement is explicit. */
  extend(
    dataset: Dataset,
    options?: { onConflict?: 'error' | 'replace' },
  ): Catalog;
}
/** Construct an isolated, immutable catalog with no bundled data.
 * @example
 * createCatalog({source:'Demo',license:'CC0-1.0',places:[{id:'a',name:'A',lat:0,lng:0}]})
 */
export function createCatalog(...datasets: Dataset[]): Catalog {
  return build([], datasets, false);
}
function build(
  previous: Place[],
  datasets: Dataset[],
  replace: boolean,
): Catalog {
  const index = new Map(previous.map((p) => [p.id, p]));
  const seen = new Set<string>();
  for (const raw of datasets) {
    const { places, source, license } = parseDataset(raw);
    for (const p of places) {
      if (seen.has(p.id) || (!replace && index.has(p.id)))
        throw new Error('Duplicate ID ' + p.id);
      seen.add(p.id);
      index.set(p.id, Object.freeze({ ...p, source, license }));
    }
  }
  const all = [...index.values()];
  const checked = new Set<string>();
  for (const p of all) {
    let current: Place | undefined = p;
    const path = new Set<string>();
    while (current && !checked.has(current.id)) {
      if (path.has(current.id)) throw new Error('Parent cycle ' + current.id);
      path.add(current.id);
      if (current.parent && !index.has(current.parent))
        throw new Error('Unknown parent ' + current.parent);
      current = current.parent ? index.get(current.parent) : undefined;
    }
    for (const id of path) checked.add(id);
  }
  const keys = all.map(
    (p) => [p, [p.id, p.name, ...(p.aliases ?? [])].map(norm)] as const,
  );
  return Object.freeze<Catalog>({
    size: index.size,
    get: (id) => index.get(id.trim().toUpperCase()),
    search(text, { parent, limit = all.length } = {}) {
      if (!Number.isSafeInteger(limit) || limit < 0)
        throw new RangeError('Invalid limit');
      const q = norm(text),
        parentId = parent?.toUpperCase();
      const buckets: [Place[], Place[], Place[]] = [[], [], []];
      for (const [p, k] of keys) {
        if (parentId !== undefined && p.parent !== parentId) continue;
        if (k.includes(q)) buckets[0].push(p);
        else if (k.some((key) => key.startsWith(q))) buckets[1].push(p);
        else if (k.some((key) => key.includes(q))) buckets[2].push(p);
      }
      return buckets.flat().slice(0, limit);
    },
    nearest(lat, lng, { parent, maxKm = Infinity } = {}) {
      coordinates(lat, lng);
      if (!(maxKm >= 0)) throw new RangeError('Invalid maxKm');
      const rad = Math.PI / 180;
      let best: { place: Place; distanceKm: number } | undefined;
      for (const p of all) {
        if (parent !== undefined && p.parent !== parent.toUpperCase()) continue;
        const h =
          Math.sin(((p.lat - lat) * rad) / 2) ** 2 +
          Math.cos(lat * rad) *
            Math.cos(p.lat * rad) *
            Math.sin(((p.lng - lng) * rad) / 2) ** 2;
        const distanceKm = 12742.0176 * Math.asin(Math.min(1, Math.sqrt(h)));
        if (distanceKm <= maxKm && (!best || distanceKm < best.distanceKm))
          best = { place: p, distanceKm };
      }
      return best;
    },
    extend(dataset, opts = {}) {
      return build(all, [dataset], opts.onConflict === 'replace');
    },
  });
}
