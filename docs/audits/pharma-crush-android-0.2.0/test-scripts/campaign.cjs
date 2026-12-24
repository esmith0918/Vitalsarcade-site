const {chromium}=require('playwright');const L=require('./lib.cjs');const fs=require('fs');
const G={'Reduce angiotensin II formation':['ace-inhibitors'],'Block AT1 receptors':['arb'],'Reduce calcium entry in arteries':['dhp-ccb'],'Beta receptor blockade':['beta-blockers'],'Vascular relaxation':['ace-inhibitors','arb','dhp-ccb'],'Reduce cholesterol synthesis':['statins'],'Inhibit serotonin reuptake':['ssri'],'Inhibit serotonin & NE reuptake':['snri'],'Enhance GABA-A signaling':['benzodiazepines'],'Increase DA & NE signaling':['amphetamine-stimulants'],'Block D2 receptors':['typical-antipsychotics'],'Activate short-acting β₂ pathway':['saba'],'Activate long-acting β₂ pathway':['laba'],'Block muscarinic receptors':['muscarinic'],'Reduce inflammatory signaling':['ics'],'Block leukotriene signaling':['ltra']};
const PROFILE=process.argv[2]||'/tmp/claude-0/s/556078471428/scratchpad/pt/profile';
const snap=page=>page.evaluate(()=>{const b=document.getElementById('board');const t=[...b.querySelectorAll('.tile')];return {n:t.length,sig:t.map(x=>x.dataset.index+':'+x.dataset.uid).sort().join(','),anim:document.getAnimations().filter(a=>a.playState==='running'&&a.effect?.target&&b.contains(a.effect.target)).length,matching:b.querySelectorAll('.matching,.swept').length,result:!document.getElementById('result').hidden,playing:document.body.dataset.session}});
async function idle(page,max=30000){const t0=Date.now();let prev='';while(Date.now()-t0<max){const s=await snap(page);if(s.result)return {result:true,ms:Date.now()-t0};if(s.n===32&&!s.anim&&!s.matching&&s.sig===prev)return {ms:Date.now()-t0};prev=s.sig;await page.waitForTimeout(140)}return {stall:true,ms:Date.now()-t0}}
async function world(ctx,url,w,out){const page=await ctx.newPage();const log=[];L.watch(page,log);const cdp=await ctx.newCDPSession(page);
 await page.goto(url+(w==='cardio'?'':'?world='+w));await page.waitForFunction(()=>document.querySelectorAll('#board .tile').length===32);
 await page.evaluate(()=>{window.__f=[];let p=performance.now();const tick=t=>{window.__f.push(t-p);p=t;requestAnimationFrame(tick)};requestAnimationFrame(tick)});
 const stages=await page.evaluate(()=>Number(document.getElementById('stageCount').textContent.split(' ')[0]));
 await page.tap('#play');const R={world:w,stages:[],log};
 let attempts=0,guard=0;
 while(guard++<80){
  await idle(page);const label=await page.evaluate(()=>document.getElementById('stageLabel').textContent.trim());
  const st={label,turns:[],maxChain:0};const t0=Date.now();let stuck=0;
  while(true){
   const id=await idle(page);if(id.stall){st.stall=(st.stall||0)+1;log.push('STALL in '+label);if(st.stall>2)break;continue}
   if(id.result)break;
   const bd=await L.board(page);
   const goals=await page.evaluate(()=>[...document.getElementById('goals').children].map(c=>({t:c.textContent,done:c.textContent.includes('✓')})));
   const seq=await page.evaluate(()=>document.getElementById('goals').className+' '+(document.getElementById('goals').dataset.sequential||''));
   const want=new Set();for(const g of goals){if(g.done)continue;const k=Object.keys(G).find(k=>g.t.includes(k));if(k)G[k].forEach(x=>want.add(x));}
   const ms=L.moves(bd).map(m=>{const n=bd.map(t=>t.k);[n[m.a],n[m.c]]=[n[m.c],n[m.a]];
     // classes matched by this swap
     const cls=new Set();const C=4,R8=8;const line=idx=>{let run=1;for(let i=1;i<=idx.length;i++){if(i<idx.length&&n[idx[i]]===n[idx[i-1]])run++;else{if(run>=3)cls.add(n[idx[i-1]]);run=1}}};for(let y=0;y<R8;y++)line([0,1,2,3].map(x=>y*C+x));for(let x=0;x<C;x++)line([...Array(R8)].map((_,y)=>y*C+x));
     return {...m,score:[...cls].filter(c=>want.has(c)).length*100+m.s+Math.random()}}).sort((a,b)=>b.score-a.score);
   if(!ms.length){stuck++;log.push('NO LEGAL MOVE seen by bot in '+label+' keys='+bd.map(t=>t.k).join(','));await page.waitForTimeout(1500);if(stuck>3)break;continue}
   const mv=ms[0];const tt=Date.now();await L.swipe(cdp,bd[mv.a].r.slice(0,2),bd[mv.c].r.slice(0,2));await page.waitForTimeout(120);
   const r=await idle(page);const chain=await page.evaluate(()=>Number((document.getElementById('message').textContent.match(/Chain ×(\d+)/)||[])[1]||1));
   st.turns.push(Date.now()-tt);st.maxChain=Math.max(st.maxChain,chain);if(chain>=5&&!R.longShot){R.longShot=true;}
   if(st.turns.length>60){log.push('too many turns '+label);break}
  }
  const res=await page.evaluate(()=>({title:document.getElementById('resultTitle').textContent,stars:document.getElementById('resultStars').getAttribute('aria-label'),summary:document.getElementById('summary').textContent.slice(0,90),again:document.getElementById('again').textContent,hidden:document.getElementById('result').hidden,disc:document.getElementById('discoveryCount').textContent}));
  Object.assign(st,res,{ms:Date.now()-t0,avgTurn:Math.round(st.turns.reduce((a,b)=>a+b,0)/Math.max(1,st.turns.length)),maxTurn:Math.max(0,...st.turns)});delete st.turns;R.stages.push(st);
  if(res.hidden){log.push('no result after '+label);break}
  const won=/cleared|complete/i.test(res.title);
  if(R.stages.filter(s=>/cleared|complete/i.test(s.title||'')).length===1&&won&&!R.shot){R.shot=1;await page.screenshot({path:'shots/10-'+w+'-result.png'});}
  if(won){attempts=0;if(new Set(R.stages.filter(s=>/cleared|complete/i.test(s.title||'')).map(s=>s.label)).size>=stages){await page.screenshot({path:'shots/11-'+w+'-finale.png'});break}}
  else if(++attempts>=6){log.push('GAVE UP on '+label);break}
  await page.waitForTimeout(900);await page.tap('#again');await page.waitForTimeout(600);
 }
 R.frames=await page.evaluate(()=>{const f=window.__f.slice(30).sort((a,b)=>a-b);const q=p=>Math.round(f[Math.floor(f.length*p)]*10)/10;return {n:f.length,p50:q(.5),p95:q(.95),p99:q(.99),max:Math.round(f[f.length-1]),over50:f.filter(x=>x>50).length,over100:f.filter(x=>x>100).length}});
 R.heap=await page.evaluate(()=>performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null);R.dom=await page.evaluate(()=>document.querySelectorAll('*').length);
 out.push(R);await page.close();}
(async()=>{const {s,url}=await L.serve();fs.rmSync(PROFILE,{recursive:true,force:true});const ctx=await chromium.launchPersistentContext(PROFILE,L.S23);const out=[];
 await Promise.all(['cardio','neural','resp'].map(w=>world(ctx,url,w,out).catch(e=>out.push({world:w,crash:String(e.stack).slice(0,600)}))));
 const page=await ctx.newPage();await page.goto(url);await page.waitForTimeout(800);const ls=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));fs.writeFileSync('ls-after-campaign.json',JSON.stringify(ls,null,1));
 fs.writeFileSync('campaign.json',JSON.stringify(out,null,1));await ctx.close();s.close();console.log('done')})();
