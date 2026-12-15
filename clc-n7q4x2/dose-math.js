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

 // Desired over have, shared by tablets, liquids and injectables.
 function doseSteps(o){
  const steps=[
   {label:'What are you solving for?',text:o.unit+' per dose'},
   {label:'Desired (the order)',text:num(o.desired)+' '+o.desiredUnit},
   {label:'Have (on hand)',text:num(o.have)+' '+o.haveUnit+' in '+num(o.quantity)+' '+o.quantityUnit}
  ]
  let d=o.desired
  if(o.desiredUnit!==o.haveUnit){
   d=toMg(o.desired,o.desiredUnit)
   steps.push({label:'Make the units match',text:num(o.desired)+' g × 1,000 = '+num(d)+' mg'})
  }
  const raw=clean(d*o.quantity/o.have)
  steps.push({label:'Set it up',text:'Desired × Quantity ÷ Have = '+num(d)+' '+o.haveUnit+' × '+num(o.quantity)+' '+o.quantityUnit+' ÷ '+num(o.have)+' '+o.haveUnit})
  steps.push({label:'Solve, then round',text:solved(raw,o.place,o.unit)})
  steps.push({label:'Does it make sense?',text:'There '+(o.quantity===1&&o.quantityUnit!=='mL'?'is ':'are ')+num(o.have)+' '+o.haveUnit+' in '+num(o.quantity)+' '+o.quantityUnit+' and the order is '+num(d)+' '+o.haveUnit+', so '+amount(roundTo(raw,o.place),o.unit)+' fits.'})
  return {raw,steps}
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

 const BUILD={
  solid(r){
   const m=pick(r,SOLID),desired=pick(r,m.orders),unit=plural(2,m.form)
   const w=doseSteps({unit,desired,desiredUnit:m.unit,have:m.have,haveUnit:'mg',quantity:1,quantityUnit:m.form,place:'whole'})
   return {...w,source:m.source,place:'whole',unit,
    stem:'The order is for '+m.drug+' '+num(desired)+' '+m.unit+' '+m.when+'. On hand: '+m.drug+' '+num(m.have)+' mg per '+m.form+'. How many '+unit+' will you give per dose?'}
  },
  liquid(r){
   const m=pick(r,LIQUID),desired=pick(r,m.orders)
   const w=doseSteps({unit:'mL',desired,desiredUnit:m.unit,have:m.have,haveUnit:'mg',quantity:m.per,quantityUnit:'mL',place:'tenth'})
   return {...w,source:m.source,place:'tenth',unit:'mL',
    stem:'The order is for '+m.drug+' '+num(desired)+' '+m.unit+' '+m.when+'. On hand: '+m.label+' '+num(m.have)+' mg/'+m.per+' mL. How many mL will you give per dose?'}
  },
  injectable(r){
   const m=pick(r,INJECT),desired=pick(r,m.orders)
   const w=doseSteps({unit:'mL',desired,desiredUnit:m.unit,have:m.have,haveUnit:m.unit,quantity:1,quantityUnit:'mL',place:'tenth'})
   return {...w,source:m.source,place:'tenth',unit:'mL',
    stem:'The order is for '+m.drug+' '+num(desired)+' '+m.unit+' '+m.when+'. On hand: '+m.label+' '+num(m.have)+' '+m.unit+'/mL. How many mL will you give per dose?'}
  },
  weight(r){
   const cefixime=r()<0.5,lb=pick(r,cefixime?[22,33,44,55]:[44,55,66,77,88]),kg=clean(lb/2.2)
   const steps=[{label:'What are you solving for?',text:'mL per dose'},{label:'Change pounds to kilograms',text:num(lb)+' lb ÷ 2.2 = '+num(kg)+' kg'}]
   let dose,have,per,stem
   if(cefixime){
    const day=clean(8*kg);dose=clean(day/2);have=100;per=5
    steps.push({label:'Dose for the day',text:'8 mg/kg/day × '+num(kg)+' kg = '+num(day)+' mg/day'})
    steps.push({label:'Split into doses',text:'Every 12 hr is 2 doses a day. '+num(day)+' mg ÷ 2 = '+num(dose)+' mg per dose'})
    stem='The order is for cefixime 8 mg/kg/day PO, divided equally every 12 hr, for a child who weighs '+num(lb)+' lb. On hand: cefixime suspension 100 mg/5 mL. How many mL will you give per dose?'
   }else{
    dose=clean(0.5*kg);have=30;per=1
    steps.push({label:'Dose for this child',text:'0.5 mg/kg × '+num(kg)+' kg = '+num(dose)+' mg per dose'})
    stem='The order is for ketorolac 0.5 mg/kg IV bolus every 6 hr for a child who weighs '+num(lb)+' lb. On hand: ketorolac injection 30 mg/mL. How many mL will you give per dose?'
   }
   const raw=clean(dose*per/have)
   steps.push({label:'Set it up',text:'Desired × Quantity ÷ Have = '+num(dose)+' mg × '+per+' mL ÷ '+have+' mg'})
   steps.push({label:'Solve, then round',text:solved(raw,'tenth','mL')})
   steps.push({label:'Does it make sense?',text:'There are '+have+' mg in '+per+' mL and this child needs '+num(dose)+' mg, so '+format(roundTo(raw,'tenth'))+' mL fits.'})
   return {raw,steps,source:'module',place:'tenth',unit:'mL',child:true,stem}
  },
  pump(r){
   const volume=pick(r,[100,250,500,1000])
   const time=volume===100?pick(r,[[15,'min'],[30,'min'],[45,'min']]):volume===250?pick(r,[[30,'min'],[45,'min'],[2,'hr']]):pick(r,[[4,'hr'],[6,'hr'],[8,'hr'],[10,'hr']])
   const hours=time[1]==='min'?clean(time[0]/60):time[0],raw=clean(volume/hours)
   const steps=[{label:'What are you solving for?',text:'mL/hr'},{label:'Volume to infuse',text:num(volume)+' mL'},{label:'Infusion time',text:time[0]+' '+time[1]}]
   if(time[1]==='min')steps.push({label:'Change minutes to hours',text:time[0]+' min ÷ 60 = '+num(hours)+' hr'})
   steps.push({label:'Set it up',text:'Volume (mL) ÷ Time (hr) = '+num(volume)+' mL ÷ '+num(hours)+' hr'})
   steps.push({label:'Solve, then round',text:solved(raw,'whole','mL/hr')})
   steps.push({label:'Does it make sense?',text:num(volume)+' mL over '+time[0]+' '+time[1]+' works out to '+format(roundTo(raw,'whole'))+' mL every hour.'})
   return {raw,steps,source:'module',place:'whole',unit:'mL/hr',
    stem:'The order is for '+pick(r,FLUIDS)+' '+num(volume)+' mL IV to infuse over '+time[0]+' '+time[1]+'. What rate in mL/hr will you set on the IV pump?'}
  },
  drip(r){
   const volume=pick(r,[100,250,500,1000,1500]),factor=pick(r,[10,15])
   const time=volume<=250?[30,'min']:[pick(r,volume===500?[4,6]:[6,8,10]),'hr']
   const minutes=time[1]==='hr'?time[0]*60:time[0],raw=clean(volume*factor/minutes)
   const steps=[{label:'What are you solving for?',text:'gtt/min'},{label:'Volume to infuse',text:num(volume)+' mL'},{label:'Drop factor',text:factor+' gtt/mL'}]
   if(time[1]==='hr')steps.push({label:'Change hours to minutes',text:time[0]+' hr × 60 = '+num(minutes)+' min'})
   else steps.push({label:'Infusion time',text:minutes+' min'})
   steps.push({label:'Set it up',text:'Volume (mL) × Drop factor ÷ Time (min) = '+num(volume)+' mL × '+factor+' gtt/mL ÷ '+num(minutes)+' min'})
   steps.push({label:'Solve, then round',text:solved(raw,'whole','gtt/min')+' You cannot count part of a drop.'})
   steps.push({label:'Does it make sense?',text:num(volume)+' mL over '+num(minutes)+' min with '+factor+' drops in each mL works out to '+format(roundTo(raw,'whole'))+' gtt/min.'})
   return {raw,steps,source:'module',place:'whole',unit:'gtt/min',
    stem:'The order is for '+pick(r,FLUIDS)+' '+num(volume)+' mL IV to infuse over '+time[0]+' '+time[1]+'. The manual IV tubing has a drop factor of '+factor+' gtt/mL. How many gtt/min will you set?'}
  },
  convert(r){
   const kinds=[
    {from:'lb',to:'kg',values:[110,154,175,198,220,250],fact:'1 kg = 2.2 lb',op:'÷',by:2.2,stem:v=>'Your patient weighs '+num(v)+' lb. What weight in kg will you record?'},
    {from:'g',to:'mg',values:[0.25,0.5,1.5,2],fact:'1 g = 1,000 mg',op:'×',by:1000,stem:v=>'The order is for '+num(v)+' g of a medication. How many mg is this?'},
    {from:'mg',to:'mcg',values:[0.125,0.25,0.5,2.5],fact:'1 mg = 1,000 mcg',op:'×',by:1000,stem:v=>'The order is for '+num(v)+' mg of a medication. How many mcg is this?'},
    {from:'tsp',to:'mL',values:[1.5,2,2.5,4.5],fact:'1 tsp = 5 mL',op:'×',by:5,stem:v=>'The dose is '+num(v)+' tsp of liquid medication. How many mL is this?'},
    {from:'tbsp',to:'mL',values:[1,2,2.5],fact:'1 tbsp = 15 mL',op:'×',by:15,stem:v=>'The dose is '+num(v)+' tbsp of liquid medication. How many mL is this?'},
    {from:'oz',to:'mL',values:[4,6,8,12,60],fact:'1 oz = 30 mL',op:'×',by:30,stem:v=>'Your patient drank '+num(v)+' oz of juice. How many mL will you record?'},
    {from:'L',to:'mL',values:[0.5,1.5,2],fact:'1 L = 1,000 mL',op:'×',by:1000,stem:v=>'The order is for '+num(v)+' L of IV fluid. How many mL is this?'}
   ]
   const k=pick(r,kinds),v=pick(r,k.values),raw=clean(k.op==='÷'?v/k.by:v*k.by)
   return {raw,source:'class',place:'tenth',unit:k.to,stem:k.stem(v),steps:[
    {label:'What are you solving for?',text:k.to},
    {label:'The fact to use',text:k.fact},
    {label:'Set it up',text:num(v)+' '+k.from+' '+k.op+' '+num(k.by)},
    {label:'Solve, then round',text:solved(raw,'tenth',k.to)}
   ]}
  },
  intake(r){
   const pool=[
    ()=>{const n=pick(r,[4,5,6,8,12]);return {say:n+' oz of '+pick(r,['water','juice','tea']),work:n+' oz × 30 = '+n*30+' mL',mL:n*30}},
    ()=>{const n=pick(r,[1,2]);return {say:n+' '+plural(n,'cup')+' of '+pick(r,['broth','milk','coffee']),work:n+' '+plural(n,'cup')+' × 240 = '+n*240+' mL',mL:n*240}},
    ()=>{const n=pick(r,[2,4,6]);return {say:n+' tbsp of gelatin',work:n+' tbsp × 15 = '+n*15+' mL',mL:n*15}},
    ()=>{const n=pick(r,[30,35,60,120]);return {say:n+' mL of liquid medication',work:n+' mL is already in mL',mL:n}}
   ]
   const items=shuffled(r,pool).slice(0,2+Math.floor(r()*3)).map(f=>f()),raw=items.reduce((sum,i)=>sum+i.mL,0)
   return {raw,source:'class',place:'whole',unit:'mL',
    stem:'During your shift the patient took in '+listed(items.map(i=>i.say))+'. What total intake in mL will you record?',
    steps:[{label:'What are you solving for?',text:'total mL'},
     ...items.map((i,n)=>({label:'Item '+(n+1),text:i.work})),
     {label:'Add them up',text:items.map(i=>num(i.mL)).join(' + ')+' = '+num(raw)+' mL'},
     {label:'Round as directed',text:'Nearest whole number: '+format(roundTo(raw,'whole'))+' mL.'}]}
  }
 }

 function make(type,seed){
  if(!BUILD[type])throw new Error('Unknown problem type: '+type)
  const p=BUILD[type](rng(seed))
  return {type,seed,title:TITLES[type],stem:p.stem,roundLine:LINE[p.place],place:p.place,unit:p.unit,answer:roundTo(p.raw,p.place),raw:p.raw,steps:p.steps,child:!!p.child,source:p.source}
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
