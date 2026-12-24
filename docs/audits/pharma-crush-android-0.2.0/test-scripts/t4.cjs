const {chromium}=require('playwright');const L=require('./lib.cjs');const fs=require('fs');
const data=require('../work/data.json');const cls=Object.fromEntries(data.medications.map(m=>[m.genericName,m.classId]));
const PROFILE='/tmp/claude-0/s/556078471428/scratchpad/pt/profile2';
(async()=>{const {s,url}=await L.serve();
 const ctx=await chromium.launchPersistentContext(PROFILE,{...L.S23,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const page=await ctx.newPage();const log=[];L.watch(page,log);const cdp=await ctx.newCDPSession(page);
 console.log('webgl',await (async()=>{await page.goto(url);return page.evaluate(()=>{const c=document.createElement('canvas');return [!!c.getContext('webgl2'),!!document.createElement('canvas').getContext('webgl')]})})());
 for(const w of ['cardio','neural','resp']){
  await page.goto(url+(w==='cardio'?'':'?world='+w));await page.waitForFunction(()=>document.querySelectorAll('#board .tile').length===32);
  // last chapter, last stage, recall mode
  await page.evaluate(()=>{const c=[...document.querySelectorAll('#chapters button')];c[c.length-1].click();const r=[...document.querySelectorAll('#route button')];r[r.length-1].click();document.getElementById('recall').click();document.getElementById('start').click()});
  await page.waitForTimeout(1500);if(w==='cardio')await page.screenshot({path:'shots/30-recall-mode.png'});
  for(let t=0;t<26;t++){
   const done=await page.evaluate(()=>!document.getElementById('result').hidden);if(done)break;
   const bd=await page.evaluate(()=>[...document.querySelectorAll('#board .tile')].sort((a,b)=>a.dataset.index-b.dataset.index).map(t=>{const b=t.getBoundingClientRect();return {name:t.querySelector('.drugname').dataset.name,r:[b.x+b.width/2,b.y+b.height/2]}}));
   const b2=bd.map(t=>({k:cls[t.name],r:t.r}));if(b2.some(t=>!t.k)){log.push('unknown name '+bd.find(t=>!cls[t.name]).name);break}
   const ms=L.moves(b2);if(!ms.length)break;const mv=ms[Math.floor(Math.random()*ms.length)];await L.swipe(cdp,b2[mv.a].r,b2[mv.c].r);await page.waitForTimeout(3500);
  }
  await page.goto(url+(w==='cardio'?'':'?world='+w));await page.waitForFunction(()=>document.querySelectorAll('#board .tile').length===32);
  await page.tap('#heroCollection');await page.waitForTimeout(1200);
  console.log(w,await page.evaluate(()=>document.getElementById('cardioCollection').innerText.replace(/\s+/g,' ').slice(60,330)));
  await page.screenshot({path:'shots/31-'+w+'-collection.png'});
  const card=await page.$('#cardioCollection .cc-card:not([disabled])');await card.tap();await page.waitForTimeout(2000);await page.screenshot({path:'shots/32-'+w+'-3d.png'});
  console.log(' 3d',await page.evaluate(()=>{const c=document.getElementById('ccCanvas');return {hidden:c.hidden,w:c.width,h:c.height,insp:document.getElementById('ccInspector').innerText.replace(/\s+/g,' ').slice(0,330)}}));
 }
 console.log('log',log);await ctx.close();s.close()})();
