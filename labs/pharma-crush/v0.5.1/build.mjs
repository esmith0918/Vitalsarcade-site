import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const read = file => readFile(path.join(root, file), 'utf8');
const baseline = await read('../v0.4.2/index.html');
const data = JSON.parse(baseline.match(/const embeddedData=(.*?);\r?\n/s)[1]);
const font = await readFile(path.join(root, '../../../pharma-force-beta/fonts/rajdhani-latin-700-normal.woff2'));
const [shell, css, polish, core, campaign, game, license] = await Promise.all(
  ['index.template.html', 'style.css', 'polish.css', 'core.mjs', 'campaign.mjs', 'game.js', 'OFL-Rajdhani.txt'].map(read));
const bundle = [core, campaign, 'const data = ' + JSON.stringify(data) + ';', game]
  .join('\n\n').replace(/^export /gm, '').replace(/<\/script/gi, '<\\/script');
const html = shell.replace('/* CAPSULE_FONT */', font.toString('base64'))
  .replace('/* STYLES */', '/* Rajdhani font license\n' + license.replaceAll('*/', '* /') + '\n*/\n' + css + '\n' + polish).replace('/* GAME */', bundle);
await writeFile(path.join(root, 'index.html'), html);
console.log('Built standalone v0.5.1/index.html (' + Buffer.byteLength(html).toLocaleString() + ' bytes)');
