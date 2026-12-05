/* Pharma Force: Beta Blockade, game logic.
   Copied from the v0.1 prototype. Rules, numbers and random rolls are unchanged.
   Added only: visual/sound hooks (PF_HOOKS), new tip wording, and a tutorial flag (G.tut)
   that is false during a real round, so a real round runs exactly the v0.1 code path.
   Coordinates are v0.1's 400x700 logic space; the renderer maps them onto the 360x780 art. */
"use strict";
const T = {
  GAME_SECONDS: 80,                       // 4 waves of 20 s
  WAVE_RATES: [0.35, 0.65, 1.15, 1.3],    // adrenaline per second, per wave
  WAVE_NAMES: ["Calm", "Rising stress", "Stress surge", "Panic surge"],
  BASE_BPM: 62, BPM_PER_STIM: 10, BPM_PER_BLOCK: -5,
  OK_LOW: 55, OK_HIGH: 100, TACHY: 105, BRADY: 50,
  MAX_STOCK: 4, REGEN_SECONDS: 2.5, BLOCK_LIFETIME: 14, STIM_MIN: 5, STIM_MAX: 9
};
const LW = 400, LH = 700;
const LHC = {x:200, y:318};
const LRING = 102;
let state = "menu";
let G;
const PF_HOOKS = { fx(){}, finish(){}, tip(){} };
const rnd = (a,b)=>a+Math.random()*(b-a);

function newGame(tut){
  const receptors = [];
  for(let i=0;i<8;i++){
    const a = (i*45+22.5)*Math.PI/180;
    receptors.push({i, a, x:LHC.x+Math.cos(a)*LRING, y:LHC.y+Math.sin(a)*LRING,
      bx:LHC.x+Math.cos(a)*(LRING+10), by:LHC.y+Math.sin(a)*(LRING+10), st:"open", t:0});
  }
  G = {receptors, parts:[], rings:[], cells:[], ecg:[],
    t:0, spawnAcc:0, stock:T.MAX_STOCK, regen:0, bpm:70, beat:0, strain:0,
    zoneTime:0, drag:null, toast:null, toastT:0, said:{}, banner:null, bannerT:0,
    lastWave:-1, result:null, flash:0, maxBlocked:0, tut:!!tut};
  for(let i=0;i<16;i++) G.cells.push({x:rnd(0,LW), y:rnd(70,560), r:rnd(5,9), v:rnd(8,22)});
}
function say(key, msg){ if(G.said[key]) return; G.said[key]=true; G.toast=msg; G.toastT=4; PF_HOOKS.tip(key,msg); }
function ring(x,y,color){ G.rings.push({x,y,color,t:0}); PF_HOOKS.fx(x,y,color); }
function counts(){ let s=0,b=0; for(const r of G.receptors){ if(r.st==="stim")s++; else if(r.st==="blocked")b++; } return {s,b}; }
function place(r){
  if(G.stock<1 || r.st==="blocked") return false;
  if(r.st==="stim"){ // simplification: the blocker displaces bound adrenaline at once
    G.parts.push({x:r.bx,y:r.by,vx:Math.cos(r.a)*70,vy:Math.sin(r.a)*70,cool:2.5,age:0});
  }
  r.st="blocked"; r.t=T.BLOCK_LIFETIME; G.stock-=1;
  ring(r.bx,r.by,"#3dff9a");
  say("block","Metoprolol occupies the beta-1 receptor. Adrenaline can't bind there while it stays.");
  return true;
}
function nearestReceptor(x,y,maxD){ let best=null,bd=maxD;
  for(const r of G.receptors){ const d=Math.hypot(r.x-x,r.y-y); if(d<bd){bd=d;best=r;} } return best; }
function spawnParticle(){
  const roll=Math.random(); let x,y;
  if(roll<0.6){ x=rnd(20,380); y=78; } else if(roll<0.8){ x=-8; y=rnd(100,430); } else { x=LW+8; y=rnd(100,430); }
  const ang=Math.atan2(LHC.y-y,LHC.x-x);
  G.parts.push({x,y,vx:Math.cos(ang)*40,vy:Math.sin(ang)*40,cool:0,age:0});
}
function update(dt){
  G.t+=dt;
  if(!G.tut){
    const wave=Math.min(3,Math.floor(G.t/(T.GAME_SECONDS/4)));
    if(wave!==G.lastWave){ G.lastWave=wave; G.banner="WAVE "+(wave+1)+" · "+T.WAVE_NAMES[wave].toUpperCase(); G.bannerT=2.2; }
    G.spawnAcc+=dt*T.WAVE_RATES[wave];
    while(G.spawnAcc>=1){ G.spawnAcc-=1; spawnParticle(); }
  }
  if(G.stock<T.MAX_STOCK){ G.regen+=dt; if(G.regen>=T.REGEN_SECONDS){ G.regen=0; G.stock+=1; } } else G.regen=0;
  for(const r of G.receptors){
    if(r.st==="stim"){ r.t-=dt; if(r.t<=0){ r.st="open";
      G.parts.push({x:r.bx,y:r.by,vx:Math.cos(r.a)*60,vy:Math.sin(r.a)*60,cool:2.5,age:0}); } }
    else if(r.st==="blocked"){ r.t-=dt; if(r.t<=0){ r.st="open"; ring(r.bx,r.by,"#6fd0ff"); } }
  }
  for(let i=G.parts.length-1;i>=0;i--){
    const p=G.parts[i]; p.age+=dt; p.cool=Math.max(0,p.cool-dt);
    p.vx+=rnd(-1,1)*60*dt; p.vy+=rnd(-1,1)*60*dt;
    let target=null,td=95;
    if(p.cool<=0){ for(const r of G.receptors){ if(r.st!=="open")continue;
        const d=Math.hypot(r.bx-p.x,r.by-p.y); if(d<td){td=d;target=r;} } }
    if(target){ const a=Math.atan2(target.by-p.y,target.bx-p.x); p.vx+=Math.cos(a)*170*dt; p.vy+=Math.sin(a)*170*dt; }
    else if(p.cool<=0){ const a=Math.atan2(LHC.y-p.y,LHC.x-p.x); p.vx+=Math.cos(a)*18*dt; p.vy+=Math.sin(a)*18*dt; }
    for(const r of G.receptors){ if(r.st!=="blocked")continue;
      const d=Math.hypot(r.bx-p.x,r.by-p.y);
      if(d<24){ const a=Math.atan2(p.y-r.by,p.x-r.bx); const sp=Math.max(55,Math.hypot(p.vx,p.vy));
        p.vx=Math.cos(a)*sp; p.vy=Math.sin(a)*sp; p.cool=1.2; ring(p.x,p.y,"#ffd27a"); } }
    const sp=Math.hypot(p.vx,p.vy), cap=75; if(sp>cap){p.vx*=cap/sp;p.vy*=cap/sp;}
    p.x+=p.vx*dt; p.y+=p.vy*dt;
    let bound=false;
    if(p.cool<=0){ for(const r of G.receptors){ if(r.st==="open" && Math.hypot(r.bx-p.x,r.by-p.y)<13){
        r.st="stim"; r.t=rnd(T.STIM_MIN,T.STIM_MAX); ring(r.bx,r.by,"#ff9a3d"); bound=true; break; } } }
    if(bound || p.x<-40||p.x>LW+40||p.y<60||p.y>570||p.age>40) G.parts.splice(i,1);
  }
  const {s,b}=counts(); G.maxBlocked=Math.max(G.maxBlocked,b);
  const target=Math.max(30,Math.min(180,T.BASE_BPM+T.BPM_PER_STIM*s+T.BPM_PER_BLOCK*b));
  G.bpm+=(target-G.bpm)*Math.min(1,dt*1.3);
  G.beat+=dt*G.bpm/60;
  if(!G.tut){
    let dStrain=0;
    if(G.bpm>T.TACHY) dStrain=(G.bpm-100)*0.2;
    else if(G.bpm<T.BRADY) dStrain=(T.BRADY-G.bpm)*0.25;
    else if(G.bpm>=T.OK_LOW && G.bpm<=T.OK_HIGH) dStrain=-2;
    G.strain=Math.max(0,Math.min(100,G.strain+dStrain*dt));
    if(G.bpm>=T.OK_LOW && G.bpm<=T.OK_HIGH) G.zoneTime+=dt;
    if(G.bpm>110) say("tachy","Open receptors let adrenaline speed up the heart. Block more of them.");
    if(G.bpm<T.BRADY) say("brady","Too much blockade slows the heart (bradycardia). Nurses check apical pulse and BP before giving.");
  }
  G.ecg.push({t:G.t,y:ecg((G.beat%1+1)%1)});
  while(G.ecg.length && (G.t-G.ecg[0].t)>4.2) G.ecg.shift();
  G.toastT=Math.max(0,G.toastT-dt); G.bannerT=Math.max(0,G.bannerT-dt);
  for(let i=G.rings.length-1;i>=0;i--){ G.rings[i].t+=dt; if(G.rings[i].t>0.6)G.rings.splice(i,1); }
  for(const c of G.cells){ c.y+=c.v*dt; if(c.y>565){c.y=72;c.x=rnd(0,LW);} }
  if(!G.tut){
    if(G.strain>=100){ finish(false, G.bpm>=100 ? "tachy":"brady"); }
    else if(G.t>=T.GAME_SECONDS){ finish(true); }
  }
}
function finish(win,why){
  const pct=Math.round(100*G.zoneTime/Math.max(1,G.t));
  let stars=0; if(win){ stars= pct>=75?3: pct>=55?2:1; }
  G.result={win,why,pct,stars,time:Math.round(G.t)}; state="over";
  PF_HOOKS.finish(G.result);
}
function ecg(p){
  const g=(c,w,a)=>a*Math.exp(-Math.pow((p-c)/w,2));
  return g(0.12,0.035,0.18)+g(0.285,0.008,-0.18)+g(0.30,0.011,1.0)+g(0.318,0.010,-0.30)+g(0.55,0.05,0.30);
}
