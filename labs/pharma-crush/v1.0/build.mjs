import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const read = file => readFile(path.join(root, file), 'utf8');
const baseline = await read('data.js');
const data = JSON.parse(baseline.match(/const embeddedData=(.*?);\r?\n/s)[1]);
const font = await readFile(path.join(root, '../../../pharma-force-beta/fonts/rajdhani-latin-700-normal.woff2'));
const [shell, css, polish, powerCss, core, campaign, powers, game, complete, completeCss, license] = await Promise.all(
  ['index.template.html', 'style.css', 'polish.css', 'powers.css', 'core.mjs', 'campaign.mjs', 'powers.mjs', 'game.js', 'complete.js', 'complete.css', 'OFL-Rajdhani.txt'].map(read));
const bundle = [core, campaign, powers, 'const data = ' + JSON.stringify(data) + ';', game, complete, await read('pharmacology.mjs'),await read('dex.js'),await read('party.js'),await read('forms.js')]
  .join('\n\n').replace(/^export /gm, '').replace(/<\/script/gi, '<\\/script');
const html = shell.replace('<!--DEX-->',await read('dex.html')).replace('/* CAPSULE_FONT */', font.toString('base64'))
  .replace('/* STYLES */', '/* Rajdhani font license\n' + license.replaceAll('*/', '* /') + '\n*/\n' + css + '\n' + polish + '\n' + powerCss + '\n' + completeCss + await read('prism.css')+await read('dex.css')+await read('party.css')+await read('forms.css')+await read('neon.css')).replace('/* GAME */', bundle);
await writeFile(path.join(root, 'index.html'), html);
console.log('Built standalone v1.0/index.html (' + Buffer.byteLength(html).toLocaleString() + ' bytes)');
