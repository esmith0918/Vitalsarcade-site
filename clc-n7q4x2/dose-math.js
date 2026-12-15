// Dosage Math for Call Light Chaos. Pure functions, no page code, so Node can test it.
// Every problem is built from a seed: the same seed always gives the same problem.
// Sources (kept out of player-facing text): 'module' = the Fundamentals review module's
// dosage calculation chapter, read with Eric on 2026-12-15; 'class' = his class math sheets.
// Drugs and strengths come only from those examples. This file does not judge dose safety.
(function(root,make){
 if(typeof module==='object'&&module.exports)module.exports=make()
 else root.DoseMath=make()
})(typeof self!=='undefined'?self:this,function(){
 const SCALE={whole:1,tenth:10,hundredth:100}
 const TENTH='Round the answer to the nearest tenth. Use a leading zero if it applies. Do not use a trailing zero.'
 const WHOLE='Round the answer to the nearest whole number. Do not use a trailing zero.'
 const LINE={whole:WHOLE,tenth:TENTH}
 const TITLES={solid:'Tablets and capsules',liquid:'Liquid dose',injectable:'Injectable dose',weight:'Dose by weight',pump:'IV pump rate',drip:'Manual IV drip rate',convert:'Conversion',intake:'Intake total'}
 const TYPES=Object.keys(TITLES)

 // Half up. toPrecision clears binary noise first, so 1.25 gives 1.3 and 0.745 gives 0.75.
 const clean=x=>Number(x.toPrecision(12))
 function roundTo(x,place){
  const s=SCALE[place]
  if(!s)throw new Error('Unknown rounding place: '+place)
  return Math.round(clean(x*s))/s
 }
 // Leading zero, no trailing zero, no thousands comma.
 const format=x=>String(Number(Number(x).toFixed(2)))
 // For stems and steps: commas at 1,000 and up, up to 4 decimals.
 function num(x){
  const [a,b]=String(Number(Number(x).toFixed(4))).split('.')
  return a.replace(/\B(?=(\d{3})+(?!\d))/g,',')+(b?'.'+b:'')
 }
 const HINTS={format:'Right number. Use a leading zero and no trailing zero, then try again.','not-a-number':'Type a number only, like 0.8',value:''}
 function check(problem,typed){
  const out=(right,reason)=>({right,reason,hint:HINTS[reason]||''})
  let t=String(typed??'').trim().replace(/\s*[A-Za-z][A-Za-z\/ ]*$/,'').trim()
  if(/^\d{1,3}(,\d{3})+$/.test(t))t=t.replaceAll(',','')
  if(!/^(\d+\.?\d*|\.\d+)$/.test(t))return out(false,'not-a-number')
  if(Math.abs(Number(t)-problem.answer)>1e-9)return out(false,'value')
  return t===format(problem.answer)?out(true,''):out(false,'format')
 }

 function rng(seed){
  let t=seed>>>0
  return ()=>{t=t+0x6D2B79F5|0;let r=Math.imul(t^t>>>15,1|t);r=r+Math.imul(r^r>>>7,61|r)^r;return ((r^r>>>14)>>>0)/4294967296}
 }
 const pick=(r,list)=>list[Math.floor(r()*list.length)]
 function shuffled(r,list){
  const a=list.slice()
  for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a
 }
 const plural=(n,word)=>word+(n===1?'':'s')
 const toMg=(value,unit)=>unit==='g'?value*1000:value
 const roundWord={whole:'nearest whole number',tenth:'nearest tenth'}
 // "1 tablet", "2 tablets". Other units (mL, mL/hr, gtt/min) never change.
 const amount=(n,unit)=>format(n)+' '+(n===1&&/^(tablet|capsule)s$/.test(unit)?unit.slice(0,-1):unit)
 const solved=(raw,place,unit)=>'= '+num(raw)+'. Rounded to the '+roundWord[place]+': '+amount(roundTo(raw,place),unit)+'.'
 const listed=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1)

 // Dimensional analysis (Eric's preferred setup, December 15): put the unit you want on the left,
 // start with the ratio that has that unit on top, then line up ratios until every other unit cancels.
 // o.ratios: [{t:[number,unit],b:[number,unit]}], first one has the wanted unit on top.
 const side=([n,unit])=>unit?num(n)+' '+unit:num(n)
 const oneLine=(lead,ratios)=>lead+' '+ratios.map(r=>side(r.t)+' / '+side(r.b)).join(' × ')
 const product=(ratios,k)=>ratios.map(r=>num(r[k][0])).join(' × ')
 function da(o){
  const lead='X '+o.unit+' =',fr=list=>list.map(r=>({top:side(r.t),bottom:side(r.b)}))
  const top=clean(o.ratios.reduce((a,r)=>a*r.t[0],1)),bottom=clean(o.ratios.reduce((a,r)=>a*r.b[0],1)),raw=clean(top/bottom)
  const steps=[
   {label:'What unit are you solving for?',text:'Put it on the left: X '+o.unit+' ='},
   {label:'Start with the ratio that has '+o.ratios[0].t[1]+' on top',text:oneLine(lead,o.ratios.slice(0,1)),lead,frac:fr(o.ratios.slice(0,1))}
  ]
  if(o.ratios.length>1)steps.push({label:'Line up the rest so the units cancel',text:oneLine(lead,o.ratios),lead,frac:fr(o.ratios)})
  steps.push({label:'Cancel the units',text:o.cancels?o.cancels+' cancel. What is left: '+o.unit+'.':'Nothing to cancel. The units already read '+o.unit+'.'})
  steps.push({label:'Solve, then round',text:(o.ratios.length>1?'Tops: '+product(o.ratios,'t')+' = '+num(top)+'. Bottoms: '+product(o.ratios,'b')+' = '+num(bottom)+'. ':'')+num(top)+' ÷ '+num(bottom)+' '+solved(raw,o.place,o.unit)})
  steps.push({label:'Does it make sense?',text:o.sense(amount(roundTo(raw,o.place),o.unit))})
  return {raw,steps,chain:o.ratios}
 }

 const SOLID=[
  {source:'module',drug:'phenytoin',form:'capsule',have:100,unit:'g',orders:[0.1,0.2,0.3],when:'PO every 8 hr'},
  {source:'module',drug:'metoprolol',form:'tablet',have:100,unit:'mg',orders:[100,200],when:'PO daily'},
  {source:'class',drug:'tolbutamide',form:'tablet',have:500,unit:'g',orders:[0.5,1,1.5],when:'PO now'}
 ]
 const LIQUID=[
  {source:'module',drug:'amoxicillin',label:'amoxicillin oral suspension',have:250,per:5,unit:'g',orders:[0.125,0.25,0.5],when:'PO every 8 hr'},
  {source:'module',drug:'acetaminophen',label:'acetaminophen liquid',have:160,per:5,unit:'mg',orders:[160,240,320,480],when:'PO every 4 hr PRN for pain'},
  {source:'class',drug:'carbamazepine',label:'carbamazepine suspension',have:50,per:5,unit:'mg',orders:[100,200],when:'PO three times a day'}
 ]
 const INJECT=[
  {source:'module',drug:'heparin',label:'heparin injection',have:10000,unit:'units',orders:[5000,6000,7000,8000,9000],when:'subcutaneously every 12 hr'},
  {source:'module',drug:'methylprednisolone',label:'methylprednisolone injection',have:40,unit:'mg',orders:[20,40,60,80],when:'by IV bolus'}
 ]
 const FLUIDS=['0.9% sodium chloride','lactated Ringer\'s','dextrose 5% in water']
 // Ratios for "this much drug on hand per this quantity", with a g to mg ratio when the order is in grams.
 function doseRatios(quantity,quantityUnit,have,haveUnit,desired,desiredUnit){
  const r=[{t:[quantity,quantityUnit],b:[have,haveUnit]}]
  if(desiredUnit==='g'&&haveUnit==='mg')r.push({t:[1000,'mg'],b:[1,'g']})
  r.push({t:[desired,desiredUnit],b:[1,'']})
  return r
 }
 const doseCancels=(haveUnit,desiredUnit)=>desiredUnit===haveUnit?haveUnit+' and '+haveUnit:'mg and mg, g and g'

 const BUILD={
  solid(r){
   const m=pick(r,SOLID),desired=pick(r,m.orders),unit=plural(2,m.form)
   const w=da({unit,place:'whole',ratios:doseRatios(1,m.form,m.have,'mg',desired,m.unit),cancels:doseCancels('mg',m.unit),
    sense:a=>'Each '+m.form+' is '+num(m.have)+' mg and the order is '+num(toMg(desired,m.unit))+' mg, so '+a+' fits.'})
   return {...w,source:m.source,place:'whole',unit,
    stem:'The order is for '+m.drug+' '+num(desired)+' '+m.unit+' '+m.when+'. On hand: '+m.drug+' '+num(m.have)+' mg per '+m.form+'. How many '+unit+' will you give per dose?'}
  },
  liquid(r){
   const m=pick(r,LIQUID),desired=pick(r,m.orders)
   const w=da({unit:'mL',place:'tenth',ratios:doseRatios(m.per,'mL',m.have,'mg',desired,m.unit),cancels:doseCancels('mg',m.unit),
    sense:a=>'There are '+num(m.have)+' mg in '+m.per+' mL and the order is '+num(toMg(desired,m.unit))+' mg, so '+a+' fits.'})
   return {...w,source:m.source,place:'tenth',unit:'mL',
    stem:'The order is for '+m.drug+' '+num(desired)+' '+m.unit+' '+m.when+'. On hand: '+m.label+' '+num(m.have)+' mg/'+m.per+' mL. How many mL will you give per dose?'}
  },
  injectable(r){
   const m=pick(r,INJECT),desired=pick(r,m.orders)
   const w=da({unit:'mL',place:'tenth',ratios:doseRatios(1,'mL',m.have,m.unit,desired,m.unit),cancels:doseCancels(m.unit,m.unit),
    sense:a=>'There are '+num(m.have)+' '+m.unit+' in 1 mL and the order is '+num(desired)+' '+m.unit+', so '+a+' fits.'})
   return {...w,source:m.source,place:'tenth',unit:'mL',
    stem:'The order is for '+m.drug+' '+num(desired)+' '+m.unit+' '+m.when+'. On hand: '+m.label+' '+num(m.have)+' '+m.unit+'/mL. How many mL will you give per dose?'}
  },
  weight(r){
   const cefixime=r()<0.5,lb=pick(r,cefixime?[22,33,44,55]:[44,55,66,77,88]),kg=clean(lb/2.2)
   const w=cefixime?da({unit:'mL',place:'tenth',
     ratios:[{t:[5,'mL'],b:[100,'mg']},{t:[8,'mg'],b:[1,'kg per day']},{t:[1,'kg'],b:[2.2,'lb']},{t:[lb,'lb'],b:[1,'']},{t:[1,'day'],b:[2,'doses']}],
     cancels:'mg and mg, kg and kg, lb and lb, day and day',
     sense:a=>num(lb)+' lb is '+num(kg)+' kg. 8 mg/kg/day is '+num(clean(8*kg))+' mg a day, or '+num(clean(4*kg))+' mg per dose. At 100 mg in 5 mL, '+a+' per dose fits.'})
    :da({unit:'mL',place:'tenth',
     ratios:[{t:[1,'mL'],b:[30,'mg']},{t:[0.5,'mg'],b:[1,'kg']},{t:[1,'kg'],b:[2.2,'lb']},{t:[lb,'lb'],b:[1,'']}],
     cancels:'mg and mg, kg and kg, lb and lb',
     sense:a=>num(lb)+' lb is '+num(kg)+' kg. 0.5 mg/kg is '+num(clean(0.5*kg))+' mg. At 30 mg in 1 mL, '+a+' fits.'})
   return {...w,source:'module',place:'tenth',unit:'mL',child:true,
    stem:cefixime?'The order is for cefixime 8 mg/kg/day PO, divided equally every 12 hr, for a child who weighs '+num(lb)+' lb. On hand: cefixime suspension 100 mg/5 mL. How many mL will you give per dose?'
     :'The order is for ketorolac 0.5 mg/kg IV bolus every 6 hr for a child who weighs '+num(lb)+' lb. On hand: ketorolac injection 30 mg/mL. How many mL will you give per dose?'}
  },
  pump(r){
   const volume=pick(r,[100,250,500,1000])
   const time=volume===100?pick(r,[[15,'min'],[30,'min'],[45,'min']]):volume===250?pick(r,[[30,'min'],[45,'min'],[2,'hr']]):pick(r,[[4,'hr'],[6,'hr'],[8,'hr'],[10,'hr']])
   const inMin=time[1]==='min'
   const w=da({unit:'mL/hr',place:'whole',
    ratios:inMin?[{t:[volume,'mL'],b:[time[0],'min']},{t:[60,'min'],b:[1,'hr']}]:[{t:[volume,'mL'],b:[time[0],'hr']}],
    cancels:inMin?'min and min':'',
    sense:a=>num(volume)+' mL over '+time[0]+' '+time[1]+' works out to '+a+'.'})
   return {...w,source:'module',place:'whole',unit:'mL/hr',
    stem:'The order is for '+pick(r,FLUIDS)+' '+num(volume)+' mL IV to infuse over '+time[0]+' '+time[1]+'. What rate in mL/hr will you set on the IV pump?'}
  },
  drip(r){
   const volume=pick(r,[100,250,500,1000,1500]),factor=pick(r,[10,15])
   const time=volume<=250?[30,'min']:[pick(r,volume===500?[4,6]:[6,8,10]),'hr']
   const inHr=time[1]==='hr'
   const w=da({unit:'gtt/min',place:'whole',
    ratios:[{t:[factor,'gtt'],b:[1,'mL']},{t:[volume,'mL'],b:[time[0],time[1]]},...(inHr?[{t:[1,'hr'],b:[60,'min']}]:[])],
    cancels:inHr?'mL and mL, hr and hr':'mL and mL',
    sense:a=>num(volume)+' mL over '+time[0]+' '+time[1]+' with '+factor+' drops in each mL works out to '+a+'. You cannot count part of a drop.'})
   return {...w,source:'module',place:'whole',unit:'gtt/min',
    stem:'The order is for '+pick(r,FLUIDS)+' '+num(volume)+' mL IV to infuse over '+time[0]+' '+time[1]+'. The manual IV tubing has a drop factor of '+factor+' gtt/mL. How many gtt/min will you set?'}
  },
  convert(r){
   const kinds=[
    {from:'lb',to:'kg',values:[110,154,175,198,220,250],ratio:{t:[1,'kg'],b:[2.2,'lb']},stem:v=>'Your patient weighs '+num(v)+' lb. What weight in kg will you record?'},
    {from:'g',to:'mg',values:[0.25,0.5,1.5,2],ratio:{t:[1000,'mg'],b:[1,'g']},stem:v=>'The order is for '+num(v)+' g of a medication. How many mg is this?'},
    {from:'mg',to:'mcg',values:[0.125,0.25,0.5,2.5],ratio:{t:[1000,'mcg'],b:[1,'mg']},stem:v=>'The order is for '+num(v)+' mg of a medication. How many mcg is this?'},
    {from:'tsp',to:'mL',values:[1.5,2,2.5,4.5],ratio:{t:[5,'mL'],b:[1,'tsp']},stem:v=>'The dose is '+num(v)+' tsp of liquid medication. How many mL is this?'},
    {from:'tbsp',to:'mL',values:[1,2,2.5],ratio:{t:[15,'mL'],b:[1,'tbsp']},stem:v=>'The dose is '+num(v)+' tbsp of liquid medication. How many mL is this?'},
    {from:'oz',to:'mL',values:[4,6,8,12,60],ratio:{t:[30,'mL'],b:[1,'oz']},stem:v=>'Your patient drank '+num(v)+' oz of juice. How many mL will you record?'},
    {from:'L',to:'mL',values:[0.5,1.5,2],ratio:{t:[1000,'mL'],b:[1,'L']},stem:v=>'The order is for '+num(v)+' L of IV fluid. How many mL is this?'}
   ]
   const k=pick(r,kinds),v=pick(r,k.values)
   const w=da({unit:k.to,place:'tenth',ratios:[k.ratio,{t:[v,k.from],b:[1,'']}],cancels:k.from+' and '+k.from,
    sense:a=>'The fact used is '+side(k.ratio.t)+' = '+side(k.ratio.b)+', so '+num(v)+' '+k.from+' is '+a+'.'})
   return {...w,source:'class',place:'tenth',unit:k.to,stem:k.stem(v)}
  },
  intake(r){
   const item=(n,unit,by,what)=>({say:n+' '+(unit==='cup'?plural(n,'cup'):unit)+' of '+what,work:by===1?n+' mL is already in mL':n+' '+(unit==='cup'?plural(n,'cup'):unit)+' × '+by+' mL / 1 '+unit+' = '+n*by+' mL',mL:n*by})
   const pool=[
    ()=>item(pick(r,[4,5,6,8,12]),'oz',30,pick(r,['water','juice','tea'])),
    ()=>item(pick(r,[1,2]),'cup',240,pick(r,['broth','milk','coffee'])),
    ()=>item(pick(r,[2,4,6]),'tbsp',15,'gelatin'),
    ()=>{const n=pick(r,[30,35,60,120]);return {say:n+' mL of liquid medication',work:n+' mL is already in mL',mL:n}}
   ]
   const items=shuffled(r,pool).slice(0,2+Math.floor(r()*3)).map(f=>f()),raw=items.reduce((sum,i)=>sum+i.mL,0)
   return {raw,source:'class',place:'whole',unit:'mL',
    stem:'During your shift the patient took in '+listed(items.map(i=>i.say))+'. What total intake in mL will you record?',
    steps:[{label:'What unit are you solving for?',text:'Total mL. Change each item to mL so the other units cancel.'},
     ...items.map((i,n)=>({label:'Item '+(n+1),text:i.work})),
     {label:'Add them up',text:items.map(i=>num(i.mL)).join(' + ')+' = '+num(raw)+' mL'},
     {label:'Round as directed',text:'Nearest whole number: '+format(roundTo(raw,'whole'))+' mL.'}]}
  }
 }

 function make(type,seed){
  if(!BUILD[type])throw new Error('Unknown problem type: '+type)
  const p=BUILD[type](rng(seed))
  return {type,seed,title:TITLES[type],stem:p.stem,roundLine:LINE[p.place],place:p.place,unit:p.unit,answer:roundTo(p.raw,p.place),raw:p.raw,steps:p.steps,chain:p.chain||[],child:!!p.child,source:p.source}
 }

 // Every type once, the extra slots go to the types with the lowest first-try rate (never tried counts lowest).
 function buildRound(seed,stats,size=10){
  const r=rng(seed),s=stats||{}
  const rate=t=>s[t]?.seen>0?(s[t].right||0)/s[t].seen:-1
  const weakest=shuffled(r,TYPES).sort((a,b)=>rate(a)-rate(b))
  const types=TYPES.slice()
  for(let i=0;types.length<size;i++)types.push(weakest[i%weakest.length])
  const seeds=new Set()
  return shuffled(r,types.slice(0,size)).map(type=>{
   let n;do n=Math.floor(r()*4294967296)>>>0;while(!n||seeds.has(n))
   seeds.add(n);return {type,seed:n}
  })
 }

 return {TYPES,TITLES,roundTo,format,check,make,buildRound}
})
