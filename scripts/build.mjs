import { readFileSync, writeFileSync } from 'node:fs';
const url = file => new URL('../' + file, import.meta.url);
const read = file => readFileSync(url(file), 'utf8').replaceAll('\r\n', '\n');
const script = ['lib/parse.mjs', 'lib/story.mjs', 'lib/paint.mjs', 'lib/player.mjs', 'lib/video.mjs', 'web/editor.js']
  .map(file => read(file).replace(/^import .*; *$/gm, '').replace(/^export /gm, ''))
  .join('\n')
  .replace(/<\/script/gi, '<\\/script');
const html = read('web/template.html')
  .replace('/*STYLE*/', () => read('web/style.css'))
  .replace('/*EXAMPLE*/', () => JSON.stringify(read('examples/retry.diff')))
  .replace('/*SCRIPT*/', () => script);
if (process.argv.includes('--check')) {
  if (read('index.html') !== html) throw new Error('Run npm run build to sync index.html.');
} else writeFileSync(url('index.html'), html);
