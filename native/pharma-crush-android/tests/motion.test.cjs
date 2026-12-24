const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/index.html'),'utf8');
const js=html.match(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/)[1];
new (Object.getPrototypeOf(async function(){}).constructor)(js);
let code=js.slice(js.indexOf('function fallDuration('),js.indexOf('function animateRowSweeps('));
code=code.slice(0,code.indexOf('function popGhosts('))+code.slice(code.indexOf('function crushBeat('));
const state={reduced:false,core:{columns:4},progress:[],board:[],stageIndex:0};
const jobs=[],checks=[];
const element=i=>({i,dataset:{form:i%2?'capsule':'caplet'},getBoundingClientRect:()=>({height:50})});
const check=(name,ok)=>{assert.ok(ok,name);checks.push(name);};
const {fallDuration,fallFrames,animateFalls,crushBeat,goalFlights}=new Function('state','$','tileAt','getComputedStyle','playMotionBatch','sleep','animateRowSweeps','bursts','stage','popGhosts','vesselScene',code+'\nreturn {fallDuration,fallFrames,animateFalls,crushBeat,goalFlights};')(
 state,()=>({}),element,()=>({rowGap:'6'}),
 entries=>{jobs.push(...entries);return Promise.resolve();},
 ()=>Promise.resolve(),()=>{},()=>{},()=>{throw Error('Reduced motion should not reach stage');},indices=>indices.map(i=>({...element(i),remove(){}})),{pulse(){}}
);
(async()=>{
 check('Fall duration increases with depth and is under 300ms at eight rows',fallDuration(1)<fallDuration(8)&&fallDuration(8)<300);
 await animateFalls([{to:0,distance:4},{to:4,distance:3},{to:8,distance:4},{to:1,distance:1}]);
 check('Shorter falls land earlier and equal-depth pieces share timing',jobs[0].options.duration>jobs[1].options.duration&&jobs[0].options.duration===jobs[2].options.duration&&jobs[3].options.duration<jobs[1].options.duration);
 check('All columns start falling together',jobs.every(j=>j.options.delay===0));
 check('Fall starts at exact origin and ends at rest',jobs[0].frames[0].transform==='translate3d(0,-224px,0)'&&jobs[0].frames.at(-1).transform==='translate3d(0,0,0)');
 let f=fallFrames(4,56);check('Acceleration increases velocity until contact',f[1].transform.includes('-210px')&&f[2].transform.includes('-168px')&&f[3].transform.includes('-98px'));
 check('Material bounce differs; no material is used to choose matches',fallFrames(4,56,'softgel')[5].transform!==fallFrames(4,56,'caplet')[5].transform);
 check('Monotonic keyframe offsets',Array.from({length:8},(_,i)=>fallFrames(i+1,56)).every(f=>f.every((v,i)=>i===0||v.offset>f[i-1].offset)&&f.at(-1).offset===1));
 jobs.length=0;
 let popped=false;await crushBeat({cleared:[0,1,2],sweptRows:[],bonus:[]},300,1,()=>popped=true);
 check('Popped capsules stay invisible until removal',jobs.length===3&&popped&&jobs.every(j=>j.frames.at(-1).opacity===0&&j.options.retainEnd===true));
 check('No artificial pre-pop pause; brief squash and shrink',jobs.every(j=>j.options.duration<=126&&j.frames.length===4));
 const animationSource=js.slice(js.indexOf('function playMotion('),js.indexOf('// Gravity uses a common'));
 let cancels=0;const animated={classList:{add(){},remove(){}},animate:()=>({finished:Promise.resolve(),cancel:()=>cancels++})};
 const {playMotion:actual,swapDuration}=new Function('state',animationSource+'\nreturn {playMotion,swapDuration};')(state);
 await actual(animated,[{opacity:1},{opacity:0}],{duration:100,retainEnd:true});
 check('Cleared animation retains final invisible frame',cancels===0);
 await actual(animated,[{transform:'none'}],{duration:100});
 check('Finished animations are released',cancels===1);
 check('Fast short swap and capped long swap',swapDuration(2)<swapDuration(100)&&swapDuration(500)===145);
 let finished=0;
 const interrupted={classList:{add(){},remove(){}},animate:()=>({finished:new Promise(()=>{}),finish:()=>finished++,cancel:()=>{}})};
 await actual(interrupted,[{opacity:1},{opacity:0}],{duration:1});
 check('Watchdog releases a stalled animation',finished===1);
 jobs.length=0;
 await animateFalls([{to:0,distance:4},{to:1,distance:1}],1.95);
 check('Spotlight slows real fall jobs without introducing a delay',jobs[0].options.duration>fallDuration(4)&&jobs[0].options.duration<=fallDuration(4)+240&&jobs[0].options.duration>jobs[1].options.duration&&jobs.every(j=>j.options.delay===0));
 jobs.length=0;
 await crushBeat({cleared:[0,1,2],sweptRows:[],bonus:[]},300,3,()=>{},null,1.95);
 check('Spotlight slows real pop jobs without holding first frame',jobs.every(j=>j.options.duration===203&&j.frames[0].offset===0&&j.frames.at(-1).opacity===0));
 state.reduced=true;jobs.length=0;
 await animateFalls([{to:0,distance:4}]);await crushBeat({cleared:[0,1,2],sweptRows:[],bonus:[]},300,2);goalFlights([],[]);
 check('Reduced motion bypasses capsule and objective animations',jobs.length===0);
 check('Gravity starts before the pop promise resolves in campaign and tutorial', (js.match(/const popDone=crushBeat/g)||[]).length===2&&(js.match(/await Promise.all\(\[popDone,fallDone\]\)/g)||[]).length===2);
 console.log(JSON.stringify({passed:checks.length,checks},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
