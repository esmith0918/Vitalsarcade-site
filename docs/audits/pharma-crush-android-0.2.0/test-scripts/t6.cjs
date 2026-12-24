const {chromium}=require('playwright');const L=require('./lib.cjs');
const PROFILE='/tmp/claude-0/s/556078471428/scratchpad/pt/profile2';
(async()=>{const {s,url}=await L.serve();
 const ctx=await chromium.launchPersistentContext(PROFILE,{...L.S23,deviceScaleFactor:2,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const page=await ctx.newPage();const log=[];L.watch(page,log);page.on('console',m=>{if(m.type()==='warning')log.push('warn: '+m.text().slice(0,400))});
 await page.route('**/index.html*',async r=>{const res=await r.fetch();let body=await res.text();const n=body.split('uniform float uYaw,uPitch,uAspect,uTablet;').length-1;body=body.replace('uniform float uYaw,uPitch,uAspect,uTablet;','uniform float uYaw,uPitch,uAspect;uniform mediump float uTablet;');console.log('patched occurrences',n);await r.fulfill({response:res,body})});
 await page.goto(url);await page.waitForFunction(()=>document.querySelectorAll('#board .tile').length===32);
 await page.tap('#heroCollection');await page.waitForTimeout(800);const card=await page.$('#cardioCollection .cc-card:not([disabled])');await card.tap();await page.waitForTimeout(1500);
 console.log('3d with one-line fix:',await page.evaluate(()=>document.getElementById('ccCanvas').dataset.rendered),log);
 await page.screenshot({path:'shots/34-3d-with-fix.png'});await ctx.close();s.close()})();
