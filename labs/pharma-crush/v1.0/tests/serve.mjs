import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hook = `\nglobalThis.qa={state,classes,data,stages,createCore,phaseFor,move,resolve,start,showMap,selectStage,render,prepareStage,applyAccessibility,fitLabels,sound,splitSuffix,showEffects,celebrateGoals,planChargeClear,applyCharges,pointsForClear,carryCharges,createTurn,creditMatches,saveKeys,getSavedRun,saveRun,practiceBoard,startTutorial,resumeSavedRun,finish};\n`;
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const requested = url.pathname === '/' ? '/index.html' : url.pathname;
  const file = path.resolve(root, '.' + requested);
  if (!file.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
  try {
    let body = await readFile(file);
    if (requested === '/index.html' && url.searchParams.has('qa')) {
      let html = body.toString('utf8').replace('setTimeout(resolve, ms)', 'setTimeout(resolve, globalThis.qa?.fast ? 0 : ms)').replace('\n</script>', hook + '\n</script>');
      if (url.searchParams.has('blocked')) html = html.replace('<script type="module">', '<script>Storage.prototype.getItem=function(){throw Error("blocked")};Storage.prototype.setItem=function(){throw Error("blocked")}</script><script type="module">');
      body = Buffer.from(html);
    }
    res.writeHead(200, { 'Content-Type': requested.endsWith('.html') ? 'text/html; charset=utf-8' : requested.endsWith('.mjs') || requested.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(body);
  } catch { res.writeHead(404); res.end('Not found'); }
});
const port = Number(process.env.PORT || 4173);
server.listen(port, '127.0.0.1', () => console.log(`Game: http://127.0.0.1:${port}/\nBrowser suite: http://127.0.0.1:${port}/tests/browser.html`));
