const {chromium}=require('playwright');const L=require('./lib.cjs');
const PROFILE='/tmp/claude-0/s/556078471428/scratchpad/pt/profile';
const hud=p=>p.evaluate(()=>({moves:document.getElementById('moves').textContent,score:document.getElementById('score').textContent,goals:document.getElementById('goals').textContent.replace(/\s+/g,' ').slice(0,120),board:[...document.querySelectorAll('#board .tile')].sort((a,b)=>a.dataset.index-b.dataset.index).map(t=>t.querySelector('.drugname')?.dataset.name).join(',')}));
async function open(){const ctx=await chromium.launchPersistentContext(PROFILE,L.S23);const page=await ctx.newPage();const log=[];L.watch(page,log);await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1')?r.continue():r.abort());return {ctx,page,log}}
(async()=>{const {s,url}=await L.serve();
 let {ctx,page,log}=await open();
 for(const w of ['cardio','neural','resp']){await page.goto(url+(w==='cardio'?'':'?world='+w));await page.waitForFunction(()=>document.querySelectorAll('#board .tile').length===32);
  console.log(w,await page.evaluate(()=>({stars:document.getElementById('campaignStars').textContent,disc:document.getElementById('heroDiscoveries').textContent,coll:document.getElementById('heroCollection').textContent,resumeHidden:document.getElementById('resumeRun').hidden,play:document.getElementById('play').textContent,route:[...document.querySelectorAll('#route button')].map(b=>b.getAttribute('aria-label')).join(' / ')})));}
 await page.goto(url);await page.waitForFunction(()=>document.querySelectorAll('#board .tile').length===32);
 await page.tap('#heroCollection');await page.waitForTimeout(1500);await page.screenshot({path:'shots/20-collection.png'});
 console.log('collection',await page.evaluate(()=>{const d=document.getElementById('cardioCollection');return {open:d.open,text:d.innerText.replace(/\s+/g,' ').slice(0,700)}}));
 const card=await page.$('#cardioCollection .cc-card:not([disabled])');if(card){await card.tap();await page.waitForTimeout(1500);await page.screenshot({path:'shots/21-collection-3d.png'});
  console.log('3d',await page.evaluate(()=>{const c=document.getElementById('ccCanvas');const gl=c.getContext('webgl2')||c.getContext('webgl');return {hidden:c.hidden,w:c.width,h:c.height,gl:!!gl,name:document.getElementById('ccMedName')?.textContent,insp:document.getElementById('ccInspector').innerText.replace(/\s+/g,' ').slice(0,400)}}));}
 console.log('log',log);
 // mid-run resume
 await page.goto(url);await page.waitForFunction(()=>document.querySelectorAll('#board .tile').length===32);
 await page.evaluate(()=>document.querySelector('#route button, #start')&&0);
 await page.tap('#play');await page.waitForTimeout(1500);const cdp=await ctx.newCDPSession(page);
 for(let i=0;i<3;i++){const bd=await L.board(page);const mv=L.moves(bd)[0];await L.swipe(cdp,bd[mv.a].r.slice(0,2),bd[mv.c].r.slice(0,2));await page.waitForTimeout(6000);}
 const before=await hud(page);console.log('before close',before.moves,before.score,before.goals, await page.evaluate(()=>document.getElementById('stageLabel').textContent));
 await ctx.close(); // full browser shutdown
 ({ctx,page,log}=await open());await page.goto(url);await page.waitForFunction(()=>document.querySelectorAll('#board .tile').length===32);
 console.log('resume visible',await page.evaluate(()=>!document.getElementById('resumeRun').hidden),await page.evaluate(()=>document.getElementById('message').textContent));
 await page.screenshot({path:'shots/22-relaunch-resume.png'});
 await page.evaluate(()=>document.getElementById('resumeRun').click());await page.waitForTimeout(1200);const after=await hud(page);
 console.log('after resume',after.moves,after.score,after.goals,'board same',after.board===before.board);
 // mid-cascade kill
 const cdp2=await ctx.newCDPSession(page);const bd=await L.board(page);const mv=L.moves(bd).sort((a,b)=>b.s-a.s)[0];await L.swipe(cdp2,bd[mv.a].r.slice(0,2),bd[mv.c].r.slice(0,2));await page.waitForTimeout(350);
 await ctx.close();
 ({ctx,page,log}=await open());await page.goto(url);await page.waitForFunction(()=>document.querySelectorAll('#board .tile').length===32);
 await page.evaluate(()=>document.getElementById('resumeRun').click());await page.waitForTimeout(1200);const mid=await hud(page);
 console.log('after mid-cascade kill',mid.moves,mid.score,'board same as pre-move',mid.board===after.board);
 console.log('log',log);await ctx.close();s.close()})();
