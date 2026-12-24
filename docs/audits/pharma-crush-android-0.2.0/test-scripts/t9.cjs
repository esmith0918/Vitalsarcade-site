const {chromium}=require('playwright');const L=require('./lib.cjs');const fs=require('fs');
const good=JSON.parse(fs.readFileSync('ls-after-campaign.json','utf8'));
const bad=['','NaN','-1','1e99','{','[]','null','{"a":1}','[null,{"x":[]},"zzz",99999]','"str"','true','x'.repeat(200000),'{"version":1,"stageIndex":0,"mode":"guided","board":[],"progress":[]}','[["__proto__"]]','{"__proto__":{"guided":1},"saba":null,"ssri":{"guided":"x","recall":-5,"meds":"no"}}'];
(async()=>{const {s,url}=await L.serve();const b=await chromium.launch();let fails=0,runs=0;
 async function trial(desc,ls,pre){const ctx=await b.newContext(L.S23);const page=await ctx.newPage();const log=[];L.watch(page,log);if(pre)await page.addInitScript(pre);
  await page.addInitScript(ls=>{if(!sessionStorage.__seeded){sessionStorage.__seeded='1';try{for(const [k,v] of Object.entries(ls))localStorage.setItem(k,v)}catch(e){}}},ls);
  for(const w of ['','?world=neural','?world=resp']){runs++;let ok=true,why='';try{await page.goto(url+w);await page.waitForFunction(()=>document.querySelectorAll('#board .tile').length===32,null,{timeout:6000});
    // must be able to start a stage and open collection/dex/world map
    await page.evaluate(()=>{document.getElementById('heroCollection').click();document.getElementById('cardioCollection').close();document.getElementById('openDex').click();document.getElementById('dex').close();document.getElementById('journalOpen').click();document.getElementById('practiceJournal').close();document.getElementById('worldMapSetup').click();document.getElementById('worldMap').close();document.getElementById('heroDiscoveries').click();document.getElementById('discoveryVault').close();});
    await page.evaluate(()=>{const r=document.getElementById('resumeRun');if(!r.hidden)r.click();else document.getElementById('play').click()});await page.waitForTimeout(250);
    const st=await page.evaluate(()=>({session:document.body.dataset.session,tiles:document.querySelectorAll('#board .tile').length,moves:document.getElementById('moves').textContent,stars:document.getElementById('campaignStars').textContent}));
    if(st.session!=='playing'||st.tiles!==32||!/^\d+$/.test(st.moves)||/NaN|undefined|-/.test(st.stars)){ok=false;why=JSON.stringify(st)}
   }catch(e){ok=false;why=String(e).slice(0,150)}
   if(log.length){ok=false;why+=' '+log.join(' ; ').slice(0,300)}
   if(!ok){fails++;console.log('FAIL',desc,w||'cardio',why)}log.length=0}
  await ctx.close()}
 for(const v of bad)await trial('all keys = '+v.slice(0,40),Object.fromEntries(Object.keys(good).map(k=>[k,v])));
 const jsonKeys=Object.keys(good).filter(k=>/practice|discoveries|relics|run$|lab$|atlas$|unlocked|selected|stars-0$|total$/.test(k));
 for(const v of bad){const ls={...good};for(const k of jsonKeys)ls[k]=v;await trial('progress keys = '+v.slice(0,40)+' (others valid)',ls)}
 // run-save specific: tampered runs
 const run={version:1,stageIndex:11,mode:'guided',moves:5,score:10,progress:[0,0,0],charge:0,hints:3,scans:2,maxChain:0,cleared:0,rowSweeps:0,chargesMade:0,board:Array.from({length:32},(_,i)=>({id:['lisinopril','losartan','amlodipine','metoprolol','atorvastatin'][(i%4+Math.floor(i/4)*2)%5],charged:false,special:null}))};
 for(const [d,mut,extra] of [['valid-ish run',r=>r],['run with foreign-world meds',r=>({...r,board:r.board.map(t=>({...t,id:'fluoxetine'}))})],['run stage 99',r=>({...r,stageIndex:99})],['run negative moves',r=>({...r,moves:-3})],['run board of nulls',r=>({...r,board:Array(32).fill(null)})],['run proto',r=>({...r,board:r.board.map(t=>({...t,id:'__proto__'}))})],['run locked stage with unlocked=0',r=>r,{'pharma-dex-v43:pharma-crush-v40-unlocked':'0'}]])await trial(d,{...good,'pharma-dex-v43:pharma-crush-v40-run':JSON.stringify(mut(run)),...(extra||{})});
 // old-version migration: legacy keys only
 await trial('legacy v1 keys only',{'pharma-crush-campaign-unlocked':'2','pharma-crush-campaign-stars-0':'3','pharma-crush-v1-unlocked':'5','pharma-crush-v30-migrated':'1','pharma-crush-v30-unlocked':'7','pharma-crush-v30-stars-3':'2','pharma-crush-v30-discoveries':'["lisinopril","bogus"]','pharma-crush-practice-v20':'{"ace-inhibitors":{"guided":3,"recall":1,"meds":["lisinopril"]}}'});
 await trial('storage full (setItem throws)',{},()=>{Storage.prototype.setItem=function(){throw new DOMException('QuotaExceededError')}});
 await trial('storage blocked (all access throws)',{},()=>{for(const m of ['getItem','setItem','removeItem','key'])Storage.prototype[m]=function(){throw new DOMException('SecurityError')}});
 console.log('trials',runs,'failures',fails);await b.close();s.close()})();
