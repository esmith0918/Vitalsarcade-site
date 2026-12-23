const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/index.html'),'utf8');
const js=html.match(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/)[1];
new Function(js); // All bundled JavaScript parses.
const code=js.slice(js.indexOf('function fallDuration('),js.indexOf('function animateRowSweeps('));
const state={reduced:false,core:{columns:4},progress:[],board:[],stageIndex:0};
const jobs=[];
const element=i=>({i,getBoundingClientRect:()=>({height:50})});
const checks=[];
const check=(name,ok)=>{assert.ok(ok,name);checks.push(name);};
const {fallDuration,animateFalls,crushBeat,goalFlights}=new Function('state','$','tileAt','getComputedStyle','playMotion','sleep','animateRowSweeps','bursts','stage',code+'\nreturn {fallDuration,animateFalls,crushBeat,goalFlights};')(
  state,()=>({}),element,()=>({rowGap:'6'}),
  (el,frames,options)=>{jobs.push({el,frames,options});return Promise.resolve();},
  ()=>Promise.resolve(),()=>{},()=>{},()=>{throw Error('Reduced motion should not reach stage');}
);
(async()=>{
  check('Fall duration increases with depth and is capped',fallDuration(1)<fallDuration(8)&&fallDuration(8)<=335);
  await animateFalls([{to:0,distance:4},{to:4,distance:3},{to:1,distance:1}]);
  check('Same column shares timing, distinct columns can land sooner',jobs[0].options.duration===jobs[1].options.duration&&jobs[2].options.duration<jobs[0].options.duration);
  check('Fall origin reflects actual row distance, ends at zero',jobs[0].frames[0].transform==='translateY(-224px)'&&jobs[0].frames[3].transform==='translateY(0) scale(1)');
  jobs.length=0;
  let popped=false;await crushBeat({cleared:[0,1,2],sweptRows:[],bonus:[]},300,1,()=>popped=true);
  check('Three popped capsules animate and progress callback runs',jobs.length===3&&popped&&jobs.every(j=>j.frames.at(-1).opacity===0));
  state.reduced=true;jobs.length=0;
  await animateFalls([{to:0,distance:4}]);await crushBeat({cleared:[0,1,2],sweptRows:[],bonus:[]},300,2);goalFlights([],[]);
  check('Reduced motion bypasses capsule and objective animations',jobs.length===0);
  console.log(JSON.stringify({passed:checks.length,checks},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
