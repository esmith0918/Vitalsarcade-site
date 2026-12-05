/* Pharma Force art module (from v0.2 art.js): procedural art baked once into sprites, drawn per frame.
   Demo patches: Rajdhani/Space Grotesk fonts, ECG labeled STYLIZED, no clamp brackets on blocked receptors. */
"use strict";
const PAL = { navy:"#08151C", mint:"#39F4A1", blue:"#55C9F4", yellow:"#FFD166", coral:"#FF6978" };
const W = 360, H = 780;
const HC = { x:180, y:344 };   // heart / lens center
const RING = 112;              // membrane mid radius
const PK = 24;                 // pocket distance outward from membrane mid
const BAKE = 3;

function mk(w,h,s){ s=s||BAKE; const c=document.createElement("canvas");
  c.width=Math.ceil(w*s); c.height=Math.ceil(h*s); const x=c.getContext("2d"); x.setTransform(s,0,0,s,0,0); return [c,x]; }
function rgbOf(col){ if(col[0]==="#"){ const n=parseInt(col.slice(1),16); return [n>>16&255,n>>8&255,n&255]; }
  const m=col.match(/[\d.]+/g); return [+m[0],+m[1],+m[2]]; }
function mix(hex,amt){ let [r,g,b]=rgbOf(hex);
  if(amt<0){ r*=1+amt; g*=1+amt; b*=1+amt; } else { r+=(255-r)*amt; g+=(255-g)*amt; b+=(255-b)*amt; }
  return `rgb(${r|0},${g|0},${b|0})`; }
function rgba(hex,a){ const [r,g,b]=rgbOf(hex); return `rgba(${r},${g},${b},${a})`; }
function rng(seed){ return function(){ seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed);
  t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function sphere(c,x,y,r,hex){ const g=c.createRadialGradient(x-r*.35,y-r*.42,r*.08,x,y,r);
  g.addColorStop(0,mix(hex,.7)); g.addColorStop(.42,hex); g.addColorStop(1,mix(hex,-.6));
  c.fillStyle=g; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill(); }
function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function cut(c,x,y,w,h,k){ c.beginPath(); c.moveTo(x+k,y); c.lineTo(x+w,y); c.lineTo(x+w,y+h-k); c.lineTo(x+w-k,y+h); c.lineTo(x,y+h); c.lineTo(x,y+k); c.closePath(); }
function hexPath(c,x,y,r,rot){ c.beginPath(); for(let i=0;i<6;i++){ const a=rot+i*Math.PI/3;
  c[i?"lineTo":"moveTo"](x+Math.cos(a)*r,y+Math.sin(a)*r); } c.closePath(); }
function receptorAngle(i){ return (i*45+22.5)*Math.PI/180; }

/* ---------------- tissue background ---------------- */
function drawFibers(c,R,n,alpha,wmin,wmax,detail){
  const th=-0.55, L=760;
  c.save(); c.translate(W/2,H/2); c.rotate(th);
  for(let i=0;i<n;i++){
    const d=-470+(i+0.5)*(940/n)+(R()-.5)*24, w=wmin+R()*(wmax-wmin), ph=R()*6;
    const yAt=x=>d+Math.sin(x*0.011+ph)*7;
    c.beginPath(); for(let x=-L;x<=L;x+=20) c.lineTo(x,yAt(x)-w/2);
    for(let x=L;x>=-L;x-=20) c.lineTo(x,yAt(x)+w/2); c.closePath();
    const g=c.createLinearGradient(0,d-w/2,0,d+w/2);
    g.addColorStop(0,rgba(PAL.coral,alpha*.25)); g.addColorStop(.5,rgba(PAL.coral,alpha)); g.addColorStop(1,rgba(PAL.coral,alpha*.2));
    c.fillStyle=g; c.fill();
    c.strokeStyle=`rgba(2,8,11,${alpha*1.6})`; c.lineWidth=1.2; c.stroke();
    if(!detail) continue;
    c.beginPath(); for(let x=-L;x<=L;x+=3.4){ const y=yAt(x); c.moveTo(x,y-w*.42); c.lineTo(x+.8,y+w*.42); }
    c.strokeStyle=`rgba(8,21,28,${alpha*.9})`; c.lineWidth=.8; c.stroke();
    let x=-L+R()*80;
    while(x<L){ const y=yAt(x); c.beginPath();
      for(let k=0;k<=6;k++){ const yy=y-w/2+k*w/6; c.lineTo(x+(k%2?3:-3),yy); }
      c.strokeStyle=rgba(PAL.yellow,alpha*.7); c.lineWidth=1; c.stroke();
      const nx=x+40+R()*20; c.beginPath(); c.ellipse(nx,yAt(nx),6,2.6,0,0,Math.PI*2);
      c.fillStyle=rgba(PAL.blue,alpha*.9); c.fill();
      x+=80+R()*50; }
  }
  for(let k=0;k<3;k++){ const d=-300+k*260+R()*40, ph=R()*6, yAt=x=>d+Math.sin(x*0.009+ph)*16;
    c.beginPath(); for(let x=-L;x<=L;x+=16) c.lineTo(x,yAt(x));
    c.strokeStyle=rgba(PAL.coral,alpha*1.3); c.lineWidth=5.5; c.stroke();
    c.strokeStyle=rgba("#2a0b12",alpha*2.2); c.lineWidth=3; c.stroke();
    for(let x=-L+R()*20;x<L;x+=11+R()*12){ c.beginPath(); c.ellipse(x,yAt(x),2.2,1.5,0,0,Math.PI*2);
      c.fillStyle=rgba(PAL.coral,alpha*3); c.fill(); } }
  c.restore();
}
function bakeBackground(){
  const [cv,c]=mk(W,H,2);
  const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,"#0d2029"); g.addColorStop(.5,PAL.navy); g.addColorStop(1,"#040b0f");
  c.fillStyle=g; c.fillRect(0,0,W,H);
  const [fc,f]=mk(W,H,1); drawFibers(f,rng(7),11,0.15,34,58,true);
  c.save(); c.filter="blur(3.5px)"; c.globalAlpha=.9; c.drawImage(fc,0,0,W,H); c.restore();
  drawFibers(c,rng(23),5,0.10,26,40,true);
  c.globalCompositeOperation="lighter";
  let lg=c.createRadialGradient(30,120,0,30,120,360); lg.addColorStop(0,rgba(PAL.blue,.13)); lg.addColorStop(1,rgba(PAL.blue,0));
  c.fillStyle=lg; c.fillRect(0,0,W,H);
  lg=c.createRadialGradient(HC.x,HC.y,40,HC.x,HC.y,250); lg.addColorStop(0,rgba(PAL.coral,.12)); lg.addColorStop(1,rgba(PAL.coral,0));
  c.fillStyle=lg; c.fillRect(0,0,W,H);
  c.globalCompositeOperation="source-over";
  const v=c.createRadialGradient(HC.x,HC.y+20,170,HC.x,HC.y+20,560); v.addColorStop(0,"rgba(2,7,10,0)"); v.addColorStop(1,"rgba(2,7,10,.88)");
  c.fillStyle=v; c.fillRect(0,0,W,H);
  return cv;
}

/* ---------------- membrane lens ---------------- */
function bakeMembrane(){
  const [cv,c]=mk(W,H,2);
  let g=c.createRadialGradient(HC.x,HC.y,10,HC.x,HC.y,RING-8);
  g.addColorStop(0,"rgba(6,18,24,.30)"); g.addColorStop(.75,"rgba(6,18,24,.62)"); g.addColorStop(1,"rgba(6,18,24,.8)");
  c.fillStyle=g; c.beginPath(); c.arc(HC.x,HC.y,RING-8,0,Math.PI*2); c.fill();
  c.strokeStyle=rgba(PAL.blue,.12); c.lineWidth=1; c.beginPath(); c.arc(HC.x,HC.y,RING+46,0,Math.PI*2); c.stroke();
  for(let d=0;d<360;d+=5){ const a=d*Math.PI/180, l=d%30===0?7:3;
    c.beginPath(); c.moveTo(HC.x+Math.cos(a)*(RING+46),HC.y+Math.sin(a)*(RING+46));
    c.lineTo(HC.x+Math.cos(a)*(RING+46-l),HC.y+Math.sin(a)*(RING+46-l));
    c.strokeStyle=rgba(PAL.blue,d%30===0?.22:.12); c.stroke(); }
  c.strokeStyle=rgba(PAL.blue,.05); c.lineWidth=36; c.beginPath(); c.arc(HC.x,HC.y,RING,0,Math.PI*2); c.stroke();
  c.strokeStyle=rgba(PAL.blue,.05); c.lineWidth=20; c.stroke();
  const rec=[]; for(let i=0;i<8;i++) rec.push(receptorAngle(i));
  for(const side of [1,-1]){
    const rad=RING+side*9.5, n=Math.round(2*Math.PI*rad/7.0);
    for(let i=0;i<n;i++){ const a=i/n*Math.PI*2+(side<0?.025:0);
      if(rec.some(ra=>{ let d=Math.abs(((a-ra)+Math.PI*3)%(Math.PI*2)-Math.PI); return d<0.17; })) continue;
      const cx=Math.cos(a), sy=Math.sin(a), px=-sy, py=cx;
      for(const o of [-1.1,1.1]){ c.beginPath();
        const r0=rad-side*3, r1=RING+side*1.2;
        c.moveTo(HC.x+cx*r0+px*o,HC.y+sy*r0+py*o);
        c.quadraticCurveTo(HC.x+cx*((r0+r1)/2)+px*(o*1.8),HC.y+sy*((r0+r1)/2)+py*(o*1.8),HC.x+cx*r1+px*o*.6,HC.y+sy*r1+py*o*.6);
        c.strokeStyle=rgba(PAL.blue,.32); c.lineWidth=.7; c.stroke(); }
      c.globalAlpha=.8; sphere(c,HC.x+cx*rad,HC.y+sy*rad,3.1,mix(PAL.blue,-.15)); c.globalAlpha=1; }
  }
  return cv;
}

/* ---------------- heart ---------------- */
const HEART_BOX={w:260,h:300,ox:130,oy:175};
function tube(c,path,w,hex){
  const passes=[[w,mix(hex,-.65),1],[w*.84,mix(hex,-.15),1],[w*.55,hex,.55],[w*.3,mix(hex,.35),.35],[w*.1,mix(hex,.7),.3]];
  passes.forEach(([lw,col,a],i)=>{ c.save(); if(i>=2) c.translate(-w*.12,-w*.1);
    c.globalAlpha=a; c.lineCap="round"; c.lineJoin="round"; c.lineWidth=lw; c.strokeStyle=col; path(c); c.stroke(); c.restore(); });
}
function heartBodyPath(c){ c.beginPath(); c.moveTo(-52,-14);
  c.bezierCurveTo(-34,-36,22,-46,50,-26); c.bezierCurveTo(68,-10,64,30,36,58);
  c.bezierCurveTo(24,70,10,80,2,80); c.bezierCurveTo(-14,72,-40,50,-54,22);
  c.bezierCurveTo(-60,8,-60,-4,-52,-14); c.closePath(); }
function coronary(c,R,x0,y0,cp,depth){
  c.beginPath(); c.moveTo(x0,y0); c.bezierCurveTo(...cp);
  c.strokeStyle=rgba(PAL.yellow,.16); c.lineWidth=6; c.stroke();
  c.strokeStyle=mix(PAL.yellow,-.05); c.lineWidth=depth?1.3:2.1; c.stroke();
  c.strokeStyle=mix(PAL.yellow,.75); c.lineWidth=depth?.5:.8; c.stroke();
  if(depth>=1) return;
  for(let k=1;k<=3;k++){ const t=k/4+(R()-.5)*.08;
    const bx=bez(x0,cp[0],cp[2],cp[4],t), by=bez(y0,cp[1],cp[3],cp[5],t);
    const s=k%2?-1:1, len=12+R()*8;
    const ex=bx+s*len*.85, ey=by+len*.55;
    coronary(c,R,bx,by,[bx+s*len*.3,by+len*.1,ex-s*len*.2,ey-len*.3,ex,ey],depth+1); }
}
function bez(a,b,c2,d,t){ const u=1-t; return u*u*u*a+3*u*u*t*b+3*u*t*t*c2+t*t*t*d; }
function bakeHeart(){
  const [cv,c]=mk(HEART_BOX.w,HEART_BOX.h);
  c.translate(HEART_BOX.ox,HEART_BOX.oy);
  tube(c,x=>{x.beginPath();x.moveTo(-30,-26);x.bezierCurveTo(-32,-50,-36,-80,-36,-104);},17,mix(PAL.blue,-.35));
  tube(c,x=>{x.beginPath();x.moveTo(-2,-26);x.bezierCurveTo(-6,-72,12,-110,38,-104);x.bezierCurveTo(58,-99,62,-80,56,-60);},21,mix(PAL.coral,-.12));
  for(const [a,b,d,e] of [[12,-108,8,-128],[27,-110,28,-131],[42,-106,48,-125]])
    tube(c,x=>{x.beginPath();x.moveTo(a,b);x.lineTo(d,e);},7.5,mix(PAL.coral,-.2));
  c.save(); c.beginPath(); c.ellipse(-46,-24,17,20,-.15,0,Math.PI*2);
  let g=c.createRadialGradient(-54,-32,2,-46,-22,28); g.addColorStop(0,mix(PAL.coral,-.05)); g.addColorStop(1,mix(PAL.coral,-.7));
  c.fillStyle=g; c.fill(); c.restore();
  tube(c,x=>{x.beginPath();x.moveTo(16,-24);x.bezierCurveTo(22,-56,34,-66,56,-72);x.bezierCurveTo(66,-74,74,-70,80,-62);},16,mix(PAL.blue,-.2));
  c.save(); c.beginPath(); c.ellipse(52,-34,14,9,.55,0,Math.PI*2);
  g=c.createRadialGradient(48,-38,1,52,-34,15); g.addColorStop(0,mix(PAL.coral,.25)); g.addColorStop(1,mix(PAL.coral,-.5));
  c.fillStyle=g; c.fill(); c.restore();
  c.save(); c.translate(0,8); c.rotate(-.3);
  heartBodyPath(c);
  g=c.createLinearGradient(-50,-40,50,75); g.addColorStop(0,mix(PAL.coral,.18)); g.addColorStop(.4,mix(PAL.coral,-.18)); g.addColorStop(1,mix(PAL.coral,-.75));
  c.fillStyle=g; c.fill();
  c.save(); heartBodyPath(c); c.clip();
  const R=rng(5);
  for(let i=0;i<26;i++){ const x0=-60+i*5; c.beginPath(); c.moveTo(x0,-40);
    c.bezierCurveTo(x0+10,0,x0*0.4+10,40,4+R()*6,80); c.strokeStyle=`rgba(60,8,22,${.10+R()*.08})`; c.lineWidth=.9; c.stroke(); }
  g=c.createRadialGradient(-26,-12,4,-20,0,85); g.addColorStop(0,"rgba(255,215,220,.30)"); g.addColorStop(1,"rgba(255,215,220,0)");
  c.fillStyle=g; c.fillRect(-80,-60,160,150);
  g=c.createRadialGradient(46,56,6,40,48,80); g.addColorStop(0,"rgba(18,4,12,.55)"); g.addColorStop(1,"rgba(18,4,12,0)");
  c.fillStyle=g; c.fillRect(-80,-60,160,150);
  c.beginPath(); c.moveTo(8,-40); c.bezierCurveTo(-2,0,-4,40,1,78); c.strokeStyle="rgba(60,8,22,.45)"; c.lineWidth=4; c.stroke();
  const CR=rng(11);
  coronary(c,CR,8,-40,[-2,0,-4,40,1,76],0);
  coronary(c,CR,-6,-36,[-28,-32,-50,-14,-54,14],0);
  coronary(c,CR,18,-40,[38,-40,54,-28,60,-4],0);
  c.restore();
  heartBodyPath(c); c.strokeStyle=rgba(PAL.blue,.55); c.lineWidth=2.2; c.stroke();
  c.beginPath(); c.ellipse(-30,-8,10,4,-.8,0,Math.PI*2); c.fillStyle="rgba(255,255,255,.18)"; c.fill();
  c.beginPath(); c.ellipse(-33,-11,3.5,1.4,-.8,0,Math.PI*2); c.fillStyle="rgba(255,255,255,.5)"; c.fill();
  c.restore();
  return cv;
}
function bakeGlow(src,box,blur,tint){
  const [cv,c]=mk(box.w,box.h,1);
  c.filter=`blur(${blur}px)`; c.drawImage(src,0,0,box.w,box.h); c.filter="none";
  c.globalCompositeOperation="source-in"; c.fillStyle=tint; c.fillRect(0,0,box.w,box.h);
  return cv;
}

/* ---------------- receptors (GPCR, 7 helices) ---------------- */
const REC_BOX={w:64,h:86,ox:32,oy:46};
function bakeReceptor(state){
  const [cv,c]=mk(REC_BOX.w,REC_BOX.h); c.translate(REC_BOX.ox,REC_BOX.oy);
  const base= state==="active"? mix(PAL.yellow,-.08) : state==="blocked"? mix(PAL.mint,-.28) : PAL.blue;
  const splay= state==="active"? .07 : state==="blocked"? .008 : .018;
  const xs=[]; for(let k=0;k<7;k++) xs.push((k-3)*4.7);
  c.lineCap="round"; c.lineWidth=1.8; c.strokeStyle=mix(base,-.25);
  for(const k of [0,2,4]){ c.beginPath(); c.moveTo(xs[k],-13); c.bezierCurveTo(xs[k],-20,xs[k+1],-20,xs[k+1],-13); c.stroke(); }
  for(const k of [1,3,5]){ c.beginPath(); c.moveTo(xs[k]+splay*14*(k-3),13); c.bezierCurveTo(xs[k],20,xs[k+1],20,xs[k+1]+splay*14*(k-2),13); c.stroke(); }
  for(const pass of [1,0]) for(let k=0;k<7;k++){ if(k%2!==pass) continue;
    const back=pass===1, w=back?5.2:6, top=back?-12:-15, bot=back?12:14, col=back?mix(base,-.22):base;
    c.save(); c.translate(xs[k],0); c.rotate((k-3)*splay);
    const g=c.createLinearGradient(-w/2,0,w/2,0);
    g.addColorStop(0,mix(col,-.5)); g.addColorStop(.3,mix(col,.38)); g.addColorStop(.55,col); g.addColorStop(1,mix(col,-.55));
    rr(c,-w/2,top,w,bot-top,w/2); c.fillStyle=g; c.fill();
    c.beginPath(); for(let y=top+3;y<bot-2;y+=3.1){ c.moveTo(-w/2+.7,y); c.lineTo(w/2-.7,y-1.5); }
    c.strokeStyle="rgba(255,255,255,.2)"; c.lineWidth=.55; c.stroke(); c.restore(); }
  for(const s of [-1,1]){ c.beginPath(); c.moveTo(s*4,-14); c.bezierCurveTo(s*16,-17,s*15,-30,s*6.5,-31);
    c.bezierCurveTo(s*9,-25,s*7,-20,s*3,-17); c.closePath();
    const g=c.createLinearGradient(0,-32,0,-14); g.addColorStop(0,mix(base,.35)); g.addColorStop(1,mix(base,-.15));
    c.fillStyle=g; c.fill(); c.strokeStyle=mix(base,-.35); c.lineWidth=.6; c.stroke(); }
  if(state==="open"){ const g=c.createRadialGradient(0,-24,0,0,-24,8); g.addColorStop(0,rgba(PAL.blue,.55)); g.addColorStop(1,rgba(PAL.blue,0));
    c.fillStyle=g; c.beginPath(); c.arc(0,-24,8,0,Math.PI*2); c.fill(); }
  const slate="#8aa9bd";
  const aShift= state==="active"? 4 : 0;
  if(state==="active"){ const g=c.createRadialGradient(-3,24+aShift,0,-3,24+aShift,13); g.addColorStop(0,rgba(PAL.yellow,.55)); g.addColorStop(1,rgba(PAL.yellow,0));
    c.fillStyle=g; c.beginPath(); c.arc(-3,24+aShift,13,0,Math.PI*2); c.fill(); }
  sphere(c,7,21,5,state==="blocked"?mix(slate,-.25):slate);
  sphere(c,11.5,27,3.2,state==="blocked"?mix(slate,-.25):mix(slate,.15));
  sphere(c,-3,23+aShift,6.5,state==="active"?PAL.yellow:state==="blocked"?mix(slate,-.25):mix(slate,.1));
  return cv;
}

/* ---------------- molecules (ball and stick from real structures) ---------------- */
function ring6(){ const a=[]; for(let k=0;k<6;k++){ const t=k*Math.PI/3; a.push([7*Math.cos(t),7*Math.sin(t),"C"]); } return a; }
function molAdrenaline(){
  const at=ring6();
  at.push([14*Math.cos(2*Math.PI/3),14*Math.sin(2*Math.PI/3),"O"]);
  at.push([-14,0,"O"]);
  at.push([13.06,-3.5,"C"],[13.06,-10.5,"O"],[19.12,0,"C"],[25.18,-3.5,"N"],[31.24,0,"C"]);
  const bonds=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[2,6],[3,7],[0,8],[8,9],[8,10],[10,11],[11,12]];
  return {at,bonds,cx:8.6,cy:-1.5,carbon:PAL.yellow};
}
function molMetoprolol(){
  const at=ring6();
  at.push([13.06,-3.5,"O"],[19.12,0,"C"],[25.18,-3.5,"C"],[25.18,-10.5,"O"],[31.24,0,"C"],[37.3,-3.5,"N"],
          [43.36,0,"C"],[49.42,-3.5,"C"],[43.36,7,"C"]);
  at.push([-13.06,3.5,"C"],[-19.12,0,"C"],[-25.18,3.5,"O"],[-31.24,0,"C"]);
  const bonds=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[0,6],[6,7],[7,8],[8,9],[8,10],[10,11],[11,12],[12,13],[12,14],
               [3,15],[15,16],[16,17],[17,18]];
  return {at,bonds,cx:9,cy:0,carbon:PAL.mint};
}
function bakeMolecule(m,box,s){
  const [cv,c]=mk(box.w,box.h,s); c.translate(box.w/2-m.cx,box.h/2-m.cy);
  const col=e=>e==="O"?PAL.coral:e==="N"?PAL.blue:m.carbon;
  c.globalCompositeOperation="lighter";
  for(const [x,y] of m.at){ const g=c.createRadialGradient(x,y,0,x,y,11); g.addColorStop(0,rgba(m.carbon,.16)); g.addColorStop(1,rgba(m.carbon,0));
    c.fillStyle=g; c.beginPath(); c.arc(x,y,11,0,Math.PI*2); c.fill(); }
  c.globalCompositeOperation="source-over";
  c.lineCap="round";
  for(const [lw,st] of [[3.2,"rgba(4,12,16,.85)"],[1.7,"rgba(255,248,232,.92)"]]){
    c.beginPath(); for(const [a,b] of m.bonds){ c.moveTo(m.at[a][0],m.at[a][1]); c.lineTo(m.at[b][0],m.at[b][1]); }
    c.lineWidth=lw; c.strokeStyle=st; c.stroke(); }
  c.beginPath(); c.arc(0,0,3.9,0,Math.PI*2); c.strokeStyle="rgba(255,248,232,.6)"; c.lineWidth=.8; c.stroke();
  for(const [x,y,e] of m.at) sphere(c,x,y,e==="C"?2.7:e==="O"?2.7:2.9,col(e));
  return cv;
}

/* ---------------- bake everything ---------------- */
const ART={};
function bakeAll(){
  ART.bg=bakeBackground(); ART.mem=bakeMembrane();
  ART.heart=bakeHeart(); ART.heartGlow=bakeGlow(ART.heart,HEART_BOX,14,rgba(PAL.coral,1));
  ART.rec={open:bakeReceptor("open"),active:bakeReceptor("active"),blocked:bakeReceptor("blocked")};
  ART.ADR_BOX={w:64,h:40}; ART.MET_BOX={w:104,h:40};
  ART.adr=bakeMolecule(molAdrenaline(),ART.ADR_BOX);
  ART.met=bakeMolecule(molMetoprolol(),ART.MET_BOX);
}

/* ---------------- runtime draw helpers ---------------- */
function drawSprite(c,img,box,x,y,rot,scale,alpha){
  c.save(); c.translate(x,y); if(rot) c.rotate(rot); if(scale!==1) c.scale(scale,scale); if(alpha!==undefined) c.globalAlpha=alpha;
  c.drawImage(img,-(box.ox!==undefined?box.ox:box.w/2),-(box.oy!==undefined?box.oy:box.h/2),box.w,box.h); c.restore();
}
function heartEnv(p){ const g=(c,w)=>Math.exp(-Math.pow((p-c)/w,2)); return g(.36,.07)*1+g(.5,.09)*.25; }
function drawHeartAt(c,phase,stim,x,y,sc){
  const p=((phase%1)+1)%1, e=heartEnv(p);
  const sx=sc*(1-.06*e), sy=sc*(1-.085*e);
  c.save(); c.globalCompositeOperation="lighter";
  c.globalAlpha=Math.min(1,.22+.35*e+.25*stim);
  c.translate(x,y); c.scale(sx*1.04,sy*1.04); c.drawImage(ART.heartGlow,-HEART_BOX.ox,-HEART_BOX.oy,HEART_BOX.w,HEART_BOX.h); c.restore();
  c.save(); c.translate(x,y+e*1.5); c.scale(sx,sy); c.drawImage(ART.heart,-HEART_BOX.ox,-HEART_BOX.oy,HEART_BOX.w,HEART_BOX.h); c.restore();
}
function recGeom(i){ const a=receptorAngle(i), dx=Math.cos(a), dy=Math.sin(a);
  return {a,dx,dy,x:HC.x+dx*RING,y:HC.y+dy*RING,px:HC.x+dx*(RING+PK),py:HC.y+dy*(RING+PK),
    gx:HC.x+dx*(RING-24),gy:HC.y+dy*(RING-24),cx:HC.x+dx*(RING+8),cy:HC.y+dy*(RING+8)}; }
function drawReceptor(c,i,state,occupant,lockT,flicker){
  const g=recGeom(i), rot=g.a+Math.PI/2;
  drawSprite(c,ART.rec[state],REC_BOX,g.x,g.y,rot,1);
  c.save(); c.translate(g.x,g.y); c.rotate(rot);
  if(occupant==="adr"){ drawSprite(c,ART.adr,ART.ADR_BOX,0,-24,0,.52); }
  if(occupant==="met"){ drawSprite(c,ART.met,ART.MET_BOX,0,-25,0,.44,flicker===undefined?1:flicker); }
  if(state==="blocked"){ const a=flicker===undefined?1:flicker;
    c.globalAlpha=a; hexPath(c,0,-25,12.5,Math.PI/6); c.fillStyle=rgba(PAL.mint,.08); c.fill();
    c.strokeStyle=rgba(PAL.mint,.9); c.lineWidth=1.5; c.stroke();
    c.globalAlpha=1;
    if(lockT>0){ const k=1-lockT; c.globalCompositeOperation="lighter";
      hexPath(c,0,-25,12.5+k*20,Math.PI/6); c.strokeStyle=rgba(PAL.mint,.7*(1-k)); c.lineWidth=2; c.stroke();
      c.globalCompositeOperation="source-over"; } }
  c.restore();
}
function drawSignal(c,i,t){
  const g=recGeom(i), x0=g.gx, y0=g.gy, x1=HC.x+g.dx*58, y1=HC.y+g.dy*62, px=-g.dy, py=g.dx;
  c.save(); c.globalCompositeOperation="lighter"; c.beginPath();
  const seg=7, bucket=Math.floor(t*16);
  for(let k=0;k<=seg;k++){ const f=k/seg, j=(k===0||k===seg)?0:Math.sin(k*12.9+i*5.3+bucket*7.7)*3.2;
    c.lineTo(x0+(x1-x0)*f+px*j,y0+(y1-y0)*f+py*j); }
  c.strokeStyle=rgba(PAL.yellow,.18); c.lineWidth=5; c.stroke();
  c.strokeStyle=rgba(PAL.yellow,.75); c.lineWidth=1.3; c.stroke();
  const f=(t*1.4+i*.37)%1, bx=x0+(x1-x0)*f, by=y0+(y1-y0)*f;
  const gg=c.createRadialGradient(bx,by,0,bx,by,7); gg.addColorStop(0,"rgba(255,245,210,.95)"); gg.addColorStop(1,rgba(PAL.yellow,0));
  c.fillStyle=gg; c.beginPath(); c.arc(bx,by,7,0,Math.PI*2); c.fill(); c.restore();
}
function drawTrail(c,x,y,vx,vy,hex,len){
  const sp=Math.hypot(vx,vy)||1, ux=vx/sp, uy=vy/sp, tx=x-ux*len, ty=y-uy*len;
  const g=c.createLinearGradient(tx,ty,x,y); g.addColorStop(0,rgba(hex,0)); g.addColorStop(1,rgba(hex,.32));
  c.save(); c.globalCompositeOperation="lighter"; c.strokeStyle=g; c.lineWidth=4; c.lineCap="round";
  c.beginPath(); c.moveTo(tx,ty); c.lineTo(x-ux*6,y-uy*6); c.stroke(); c.restore();
}
function drawSparks(c,list){ c.save(); c.globalCompositeOperation="lighter";
  for(const s of list){ c.globalAlpha=Math.max(0,Math.min(1,s.a)); c.fillStyle=s.col; c.beginPath(); c.arc(s.x,s.y,s.r,0,Math.PI*2); c.fill(); }
  c.restore(); }

/* ---------------- HUD pieces ---------------- */
const FONT="'Rajdhani','Space Grotesk',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";
const FONT_UI="'Space Grotesk',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";
function txt(c,s,x,y,size,color,align,weight,spacing,font){
  c.font=`${weight||600} ${size}px ${font||FONT}`; c.fillStyle=color; c.textAlign=align||"left"; c.textBaseline="alphabetic";
  if("letterSpacing" in c) c.letterSpacing=(spacing||0)+"px"; c.fillText(s,x,y); if("letterSpacing" in c) c.letterSpacing="0px"; }
function tw(c,s,size,weight,spacing,font){ c.font=`${weight||600} ${size}px ${font||FONT}`;
  if("letterSpacing" in c) c.letterSpacing=(spacing||0)+"px"; const w=c.measureText(s).width; if("letterSpacing" in c) c.letterSpacing="0px"; return w; }
function statusOf(bpm){
  if(bpm>110) return {label:"TACHYCARDIA",col:PAL.coral};
  if(bpm>100) return {label:"OVERSTIMULATED",col:PAL.yellow};
  if(bpm<50) return {label:"BRADYCARDIA",col:PAL.coral};
  if(bpm<55) return {label:"OVERBLOCKED",col:PAL.blue};
  return {label:"STABLE",col:PAL.mint};
}
function drawHUD(c,h){
  let g=c.createLinearGradient(0,0,0,150); g.addColorStop(0,"rgba(4,12,16,.95)"); g.addColorStop(.75,"rgba(4,12,16,.55)"); g.addColorStop(1,"rgba(4,12,16,0)");
  c.fillStyle=g; c.fillRect(0,0,W,150);
  txt(c,"PHARMA",16,25,13,"#EAFBF3","left",700,2.5);
  const pw=tw(c,"PHARMA",13,700,2.5);
  txt(c,"FORCE",16+pw+2,25,13,PAL.mint,"left",700,2.5);
  const st=statusOf(h.bpm);
  txt(c,String(Math.round(h.bpm)),14,80,54,"#F2FBF8","left",700,-1);
  const bw=tw(c,String(Math.round(h.bpm)),54,700,-1);
  txt(c,"BPM",14+bw+6,66,13,"rgba(220,235,240,.7)","left",700,1);
  txt(c,"GAME",14+bw+6,79,9,"rgba(220,235,240,.4)","left",700,1);
  txt(c,"STRAIN",16,99,10,"rgba(220,235,240,.55)","left",700,1);
  cut(c,60,93,62,5,2); c.fillStyle="rgba(255,255,255,.08)"; c.fill();
  if(h.strain>0){ cut(c,60,93,Math.max(4,62*h.strain/100),5,2); c.fillStyle=h.strain>60?PAL.coral:h.strain>30?PAL.yellow:mix(PAL.mint,-.2); c.fill(); }
  const sx=148;
  txt(c,"STIMULATION",sx,50,10,"rgba(220,235,240,.6)","left",700,1.2);
  txt(c,Math.round(h.stim*100)+"%",sx,75,25,PAL.yellow,"left",700);
  for(let k=0;k<8;k++){ cut(c,sx+k*11,82,9,10,3); c.fillStyle= k<h.active? PAL.yellow : "rgba(255,209,102,.12)"; c.fill(); }
  const ox=272, oy=72;
  txt(c,"RECEPTORS",254,50,10,"rgba(220,235,240,.6)","left",700,1.2);
  for(let k=0;k<8;k++){ const a0=receptorAngle(k)-0.32, a1=receptorAngle(k)+0.32;
    c.beginPath(); c.arc(ox,oy+6,14,a0,a1); c.lineWidth=5; c.lineCap="butt";
    const s=h.states[k]; c.strokeStyle= s==="active"?PAL.yellow : s==="blocked"?PAL.mint : rgba(PAL.blue,.45); c.stroke(); }
  c.beginPath(); c.arc(ox,oy+6,5,0,Math.PI*2); c.fillStyle=rgba(PAL.coral,.85); c.fill();
  txt(c,h.blocked+" blocked",293,72,11,PAL.mint,"left",700);
  txt(c,h.active+" active",293,87,11,PAL.yellow,"left",700);
  const gx0=16, gx1=344, gy=110, map=b=>gx0+(Math.max(35,Math.min(150,b))-35)/115*(gx1-gx0);
  const segs=[[35,50,PAL.coral,.55],[50,55,PAL.blue,.7],[55,100,PAL.mint,.75],[100,110,PAL.yellow,.7],[110,150,PAL.coral,.55]];
  for(const [a,b,col,al] of segs){ cut(c,map(a)+1,gy,map(b)-map(a)-2,5,2); c.fillStyle=rgba(col,al*.55); c.fill(); }
  const mx=map(h.bpm);
  c.save(); c.globalCompositeOperation="lighter"; const mg=c.createRadialGradient(mx,gy+2.5,0,mx,gy+2.5,12);
  mg.addColorStop(0,rgba(st.col,.7)); mg.addColorStop(1,rgba(st.col,0)); c.fillStyle=mg; c.beginPath(); c.arc(mx,gy+2.5,12,0,Math.PI*2); c.fill(); c.restore();
  c.beginPath(); c.moveTo(mx,gy-1); c.lineTo(mx-5,gy-8); c.lineTo(mx+5,gy-8); c.closePath(); c.fillStyle="#F2FBF8"; c.fill();
  c.beginPath(); c.arc(mx,gy+2.5,4.2,0,Math.PI*2); c.fillStyle=st.col; c.fill(); c.strokeStyle="#F2FBF8"; c.lineWidth=1.5; c.stroke();
  txt(c,"OVERBLOCKED",16,132,10,rgba(PAL.blue,.85),"left",700,1);
  txt(c,"STABLE",map(77.5),132,10,rgba(PAL.mint,.95),"center",700,1);
  txt(c,"OVERSTIMULATED",344,132,10,rgba(PAL.coral,.9),"right",700,1);
  const cw=tw(c,st.label,12,700,1)+30;
  cut(c,344-cw,10,cw,22,6); c.fillStyle=rgba(st.col,.12); c.fill(); c.strokeStyle=rgba(st.col,.6); c.lineWidth=1; c.stroke();
  c.beginPath(); c.arc(344-cw+12,21,3.2,0,Math.PI*2); c.fillStyle=st.col; c.fill();
  txt(c,st.label,344-cw+20,26,12,st.col,"left",700,1);
}
function drawWaveLabel(c,h){
  const lab="WAVE "+h.wave+"/4";
  txt(c,lab,16,550,11,"rgba(220,235,240,.6)","left",700,1.4);
  const ww=tw(c,lab,11,700,1.4);
  txt(c,"·  "+h.waveName.toUpperCase(),16+ww+6,550,11,h.wave>=3?PAL.yellow:"rgba(220,235,240,.9)","left",700,1.4);
  txt(c,h.timeLeft,344,550,11,"rgba(220,235,240,.6)","right",700,1.4);
}
function ecgShape(p){ const g=(c,w,a)=>a*Math.exp(-Math.pow((p-c)/w,2));
  return g(.12,.035,.16)+g(.28,.012,-.14)+g(.30,.017,1)+g(.322,.014,-.26)+g(.55,.05,.28); }
function drawECG(c,samples,tNow,rhythm,rcol){
  const x0=16,x1=344,y0=572,h=52;
  c.save();
  c.strokeStyle=rgba(PAL.blue,.07); c.lineWidth=1; c.beginPath();
  for(let x=x0;x<=x1;x+=16){ c.moveTo(x,y0); c.lineTo(x,y0+h); } for(let y=y0;y<=y0+h;y+=13){ c.moveTo(x0,y); c.lineTo(x1,y); } c.stroke();
  txt(c,"ECG · STYLIZED",x0,y0-5,10,"rgba(220,235,240,.5)","left",700,1.2);
  txt(c,rhythm,x1,y0-5,10,rcol,"right",700,1.2);
  const span=4.2, speed=(x1-x0)/span;
  let px=null,py=null;
  c.lineCap="round"; c.lineJoin="round";
  for(const s of samples){ const x=x1-(tNow-s.t)*speed; if(x<x0) continue; const y=y0+h*.7-s.y*h*.55;
    if(px!==null){ const age=(x-x0)/(x1-x0); c.strokeStyle=rgba(rcol,.15+.85*age); c.lineWidth=1.8;
      c.beginPath(); c.moveTo(px,py); c.lineTo(x,y); c.stroke(); }
    px=x; py=y; }
  if(px!==null){ c.globalCompositeOperation="lighter"; const g=c.createRadialGradient(px,py,0,px,py,9);
    g.addColorStop(0,"rgba(255,255,255,.95)"); g.addColorStop(1,rgba(rcol,0)); c.fillStyle=g; c.beginPath(); c.arc(px,py,9,0,Math.PI*2); c.fill(); }
  c.restore();
}
const SLOT={y:688,w:72,h:58,xs:[24,104,184,264]};
function drawTray(c,stock,maxStock,regenFrac,hideSlot,pulse){
  cut(c,12,638,336,136,14); const g=c.createLinearGradient(0,638,0,774);
  g.addColorStop(0,"rgba(14,34,42,.88)"); g.addColorStop(1,"rgba(7,19,24,.94)"); c.fillStyle=g; c.fill();
  c.strokeStyle=rgba(PAL.blue,.22); c.lineWidth=1; c.stroke();
  c.beginPath(); c.moveTo(12+14,638); c.lineTo(120,638); c.strokeStyle=PAL.mint; c.lineWidth=2; c.stroke();
  txt(c,"METOPROLOL",28,665,19,"#EAFBF3","left",700,1.5);
  txt(c,"Beta-1 selective blocker  ·  stem -olol",28,681,11,rgba(PAL.blue,.85),"left",500,0,FONT_UI);
  const lab=stock+" READY"; const cw=tw(c,lab,12,700,1)+20;
  cut(c,332-cw,650,cw,20,5); c.fillStyle=rgba(PAL.mint,.12); c.fill(); c.strokeStyle=rgba(PAL.mint,.5); c.stroke();
  txt(c,lab,332-cw/2,665,12,PAL.mint,"center",700,1);
  for(let k=0;k<maxStock;k++){ const x=SLOT.xs[k], y=SLOT.y;
    cut(c,x,y,SLOT.w,SLOT.h,10);
    const filled=k<stock && k!==hideSlot;
    c.fillStyle=filled?rgba(PAL.mint,.07+(pulse||0)*.1):"rgba(255,255,255,.03)"; c.fill();
    c.strokeStyle=filled?rgba(PAL.mint,.42+(pulse||0)*.4):"rgba(255,255,255,.08)"; c.lineWidth=1; c.stroke();
    if(filled) drawSprite(c,ART.met,ART.MET_BOX,x+SLOT.w/2,y+SLOT.h/2,-.12,.62);
    else if(k===stock){ c.beginPath(); c.arc(x+SLOT.w/2,y+SLOT.h/2,11,-Math.PI/2,-Math.PI/2+Math.PI*2*regenFrac);
      c.strokeStyle=PAL.mint; c.lineWidth=2.5; c.lineCap="round"; c.stroke();
      c.beginPath(); c.arc(x+SLOT.w/2,y+SLOT.h/2,11,0,Math.PI*2); c.strokeStyle="rgba(255,255,255,.08)"; c.lineWidth=2.5; c.stroke(); } }
  txt(c,"Drag a molecule onto a receptor, or tap a receptor",180,757,10.5,"rgba(220,235,240,.65)","center",500,0,FONT_UI);
}
function wrapLines(c,s,maxW,size,weight,font){ c.font=`${weight||600} ${size}px ${font||FONT_UI}`;
  const words=s.split(" "), out=[]; let line="";
  for(const w of words){ const t=line?line+" "+w:w; if(c.measureText(t).width>maxW && line){ out.push(line); line=w; } else line=t; }
  if(line) out.push(line); return out; }
function drawToast(c,msg,alpha){
  c.save(); c.globalAlpha=alpha;
  const lines=wrapLines(c,msg,284,12,500), hh=14+lines.length*16;
  const x=16, y=146, w=328; cut(c,x,y,w,hh,8); c.fillStyle="rgba(6,20,26,.92)"; c.fill(); c.strokeStyle=rgba(PAL.mint,.4); c.lineWidth=1; c.stroke();
  c.fillStyle=PAL.mint; c.fillRect(x,y+8,3,hh-16);
  lines.forEach((l,i)=>txt(c,l,x+16,y+21+i*16,12,"#EAFBF3","left",500,0,FONT_UI));
  c.restore();
}
