import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { parseDataset } from '../.build/catalog.js';
// Only explicitly added extension files are considered. Never scan the project tree.
const sets = [];
for (const item of readdirSync('extensions', { withFileTypes: true }).sort(
  (a, b) => (a.name < b.name ? -1 : 1),
)) {
  if (!/\.(geo)?json$/.test(item.name) || item.name.startsWith('.')) continue;
  if (!item.isFile()) throw Error('Expected regular file ' + item.name);
  try {
    sets.push(
      parseDataset(JSON.parse(readFileSync('extensions/' + item.name, 'utf8'))),
    );
  } catch (error) {
    throw Error(item.name + ' — ' + error.message);
  }
}
const src = JSON.stringify(sets, null, 2).replaceAll('<', '\\u003c');
writeFileSync(
  'src/extensions.ts',
  '// Generated from extensions/. Edit the source JSON files.\nexport const extensions:unknown[] = ' +
    src +
    ';\n',
);
