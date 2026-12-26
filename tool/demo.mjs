import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const read = (p) => readFileSync(p, 'utf8');
const sources = [
  'dist/catalog.js',
  'dist/seed.js',
  'dist/extensions.js',
  'dist/index.js',
];
const runtime = sources
  .map((p) =>
    read(p)
      .replace(/^import .*$/gm, '')
      .replace(/^export \* .*$/gm, '')
      .replace(/^export /gm, ''),
  )
  .join('\n');
if (/<\/script/i.test(runtime)) throw Error('Unexpected script terminator');
const page = read('tool/demo.html')
  .replace('</html>', () => '<style>#rows[hidden],#list[hidden],#results[hidden],#summary-card[hidden],#toggle-summary[hidden]{display:none!important}</style><script>' + read('tool/views.js') + '</script></html>')
  .replace('/* LIBRARY */', () => runtime)
  .replace('<!-- NOTICE -->', () =>
    read('NOTICE.md').replaceAll('&', '&amp;').replaceAll('<', '&lt;'),
  );
mkdirSync('docs', { recursive: true });
writeFileSync('docs/index.html', page);
