const {chromium}=require('playwright');const L=require('./lib.cjs');const fs=require('fs');
const PROFILE='/tmp/claude-0/s/556078471428/scratchpad/pt/profile2';fs.rmSync(PROFILE,{recursive:true,force:true});
async function open(){const ctx=await chromium.launchPersistentContext(PROFILE,L.S23);const page=await ctx.newPage();const log=[];L.watch(page,log);await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1')?r.continue():r.abort());return {ctx,page,log}}
(async()=>{const {s,url}=await L.serve();
 let {ctx,page,log}=await open();await page.goto(url);await page.waitForTimeout(500);
 await page.evaluate(ls=>{localStorage.clear();for(const [k,v] of Object.entries(ls))localStorage.setItem(k,v)},JSON.parse(fs.readFileSync('ls-after-campaign.json','utf8')));
 await ctx.close();({ctx,page,log}=await open());
 for(const w of ['cardio','neural','resp']){await page.goto(url+(w==='cardio'?'':'?world='+w));await page.waitForFunction(()=>document.querySelectorAll('#board .tile').length===32);
  console.log(w,await page.evaluate(()=>({stars:document.getElementById('campaignStars').textContent,disc:document.getElementById('heroDiscoveries').textContent,coll:document.getElementById('heroCollection').textContent,play:document.getElementById('play').textContent,locked:[...document.querySelectorAll('#chapters button')].length})));}
 await page.goto(url);await page.waitForFunction(()=>document.querySelectorAll('#board .tile').length===32);
 await page.tap('#heroCollection');await page.waitForTimeout(1500);await page.screenshot({path:'shots/20-collection.png'});
 console.log('collection',await page.evaluate(()=>{const d=document.getElementById('cardioCollection');return {open:d.open,text:d.innerText.replace(/\s+/g,' ').slice(0,420)}}));
 const card=await page.$('#cardioCollection .cc-card:not([disabled])');if(card){await card.tap();await page.waitForTimeout(1800);await page.screenshot({path:'shots/21-collection-3d.png'});
  console.log('3d',await page.evaluate(()=>{const c=document.getElementById('ccCanvas');return {hidden:c.hidden,w:c.width,h:c.height,insp:document.getElementById('ccInspector').innerText.replace(/\s+/g,' ').slice(0,500)}}));}
 await page.evaluate(()=>document.getElementById('cardioCollection').close());
 await page.tap('#worldMapSetup').catch(async()=>{await page.evaluate(()=>document.getElementById('worldMapSetup').click())});await page.waitForTimeout(1200);await page.screenshot({path:'shots/23-worldmap.png'});
 console.log('worldmap',await page.evaluate(()=>document.getElementById('worldMap').innerText.replace(/\s+/g,' ').slice(0,900)));
 console.log('log',log);await ctx.close();s.close()})();
