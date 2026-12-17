// Dosage Math for Call Light Chaos. Pure functions, no page code, so Node can test it.
// Every problem is built from a seed: the same seed always gives the same problem.
// Sources (kept out of player-facing text): 'module' = the Fundamentals review module's
// dosage calculation chapter, read with Eric on 2026-12-15; 'class' = his class math sheets;
// 'medsurg' = NURS 211 Med/Surg I Additional Practice Medication Calculation Questions, read
// with Eric on 2026-12-17; 'fund' = Fundamentals NURS 103/231/LPVN 100 worksheets (2026-12-17);
// 'ati' = ATI Dosage Calculation 4.0 Critical Care item types, rewritten in new words, never copied.
// Drugs and strengths come only from those examples. This file does
// not judge dose safety, except the safe-dose problems, which use the course's own parameters.
// Two levels: 'core' (NURS 104) and 'medsurg' (NURS 211). Med-Surg types start with 'ms-' so
// their titles, stats and personal bests never mix with NURS 104.
// Left out on purpose from the Med-Surg sheet: Zofran 2 mg/5 mL (the real oral solution is
// 4 mg/5 mL) and Zosyn 50 mg (real adult doses are 2.25 to 4.5 g). The game does not drill
// strengths that do not exist.
(function(root,make){
 if(typeof module==='object'&&module.exports)module.exports=make()
 else root.DoseMath=make()
})(typeof self!=='undefined'?self:this,function(){
 const SCALE={whole:1,tenth:10,hundredth:100}
 const TENTH='Round the answer to the nearest tenth. Use a leading zero if it applies. Do not use a trailing zero.'
 const WHOLE='Round the answer to the nearest whole number. Do not use a trailing zero.'
 const HUNDREDTH='Round the answer to the nearest hundredth. Use a leading zero if it applies. Do not use a trailing zero.'
 const LINE={whole:WHOLE,tenth:TENTH,hundredth:HUNDREDTH}
 const TITLES={solid:'Tablets and capsules',liquid:'Liquid dose',injectable:'Injectable dose',weight:'Dose by weight',pump:'IV pump rate',drip:'Manual IV drip rate',convert:'Conversion',intake:'Intake total',bag:'How long the bag lasts',insulin:'Insulin drip rate','ms-titrate':'Weight-based drip · Adult Care',
  'ms-dose':'Medication dose · Adult Care','ms-ivpb':'IVPB rate · Adult Care','ms-safe':'Safe dose check · Adult Care','ms-bag':'How long the bag lasts · Adult Care'}
 const TYPES=Object.keys(TITLES)
 const LEVELS={core:['solid','liquid','injectable','weight','pump','drip','convert','intake','bag','insulin'],medsurg:['ms-dose','ms-ivpb','ms-safe','ms-bag','ms-titrate']}
 // Every round has each anchor type once; the rest of the slots go to the weakest types of the level,
 // so newer types (bag, insulin) come up first as extras and then whenever they are weak.
 const ANCHORS={core:['solid','liquid','injectable','weight','pump','drip','convert','intake'],medsurg:LEVELS.medsurg}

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
  // alsoAccept: a second answer the course key uses, such as a bag time cut off instead of rounded.
  const hit=[problem.answer,...(problem.alsoAccept||[])].find(a=>Math.abs(Number(t)-a)<=1e-9)
  if(hit===undefined)return out(false,'value')
  return t===format(hit)?out(true,''):out(false,'format')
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
 const roundWord={whole:'nearest whole number',tenth:'nearest tenth',hundredth:'nearest hundredth'}
 // "1 tablet", "2 tablets". Other units (mL, mL/hr, gtt/min) never change.
 const amount=(n,unit)=>format(n)+' '+(n===1&&/^(tablet|capsule)s$/.test(unit)?unit.slice(0,-1):unit)
 const solved=(raw,place,unit)=>'= '+num(raw)+'. Rounded to the '+roundWord[place]+': '+amount(roundTo(raw,place),unit)+'.'
 const listed=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1)

 // Dimensional analysis (ordered-first, the convention Eric's tutor and course use, December 17):
 // put the unit you want on the left, START with what is ordered, then line up conversions and the
 // patient's weight, and END with what is available (the label or drop factor) so it carries you
 // into the unit you measure. Reordering factors never changes the answer, only the teaching order.
 // o.ratios: [{t:[number,unit],b:[number,unit]}], first one is the order as written.
 // o.start: optional override for the step-2 label when the stem gives a value rather than an order.
 const side=([n,unit])=>unit?num(n)+' '+unit:num(n)
 const oneLine=(lead,ratios)=>lead+' '+ratios.map(r=>side(r.t)+' / '+side(r.b)).join(' × ')
 const product=(ratios,k)=>ratios.map(r=>num(r[k][0])).join(' × ')
 function da(o){
  const lead='X '+o.unit+' =',fr=list=>list.map(r=>({top:side(r.t),bottom:side(r.b)}))
  const top=clean(o.ratios.reduce((a,r)=>a*r.t[0],1)),bottom=clean(o.ratios.reduce((a,r)=>a*r.b[0],1)),raw=clean(top/bottom)
  const steps=[
   {label:'What unit are you solving for?',text:'Put it on the left: X '+o.unit+' ='},
   {label:o.start||'Start with what is ordered',text:oneLine(lead,o.ratios.slice(0,1)),lead,frac:fr(o.ratios.slice(0,1))}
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
 const FLUIDS=['0.9% sodium chloride','lactated Ringer\'s','dextrose 5% in water','0.45% sodium chloride',
  'dextrose 5% in 0.9% sodium chloride','dextrose 5% in 0.45% sodium chloride']
 // Volume paired with the times that are ordered with it, so every problem reads like a real order.
 // These are volumes and clock times, not drug doses, so they are not tied to a course example.
 const PUMP_VOLUMES=[
  [50,[[15,'min'],[20,'min'],[30,'min'],[1,'hr']]],
  [100,[[15,'min'],[20,'min'],[30,'min'],[45,'min'],[1,'hr']]],
  [150,[[30,'min'],[45,'min'],[1,'hr']]],
  [250,[[30,'min'],[45,'min'],[1,'hr'],[2,'hr']]],
  [500,[[2,'hr'],[3,'hr'],[4,'hr'],[6,'hr'],[8,'hr']]],
  [750,[[4,'hr'],[6,'hr'],[8,'hr']]],
  [1000,[[4,'hr'],[6,'hr'],[8,'hr'],[10,'hr'],[12,'hr'],[16,'hr'],[24,'hr']]]
 ]
 // Macrodrip sets (10, 15, 20 gtt/mL) take ordinary adult volumes. Microdrip (60 gtt/mL) is paired
 // only with small volumes over longer times so the drip rate stays countable, the way it is used.
 const MACRODRIP=[
  [50,[[30,'min'],[1,'hr']]],
  [100,[[30,'min'],[45,'min'],[1,'hr'],[2,'hr']]],
  [250,[[1,'hr'],[2,'hr'],[3,'hr']]],
  [500,[[2,'hr'],[3,'hr'],[4,'hr'],[6,'hr']]],
  [750,[[4,'hr'],[6,'hr'],[8,'hr']]],
  [1000,[[6,'hr'],[8,'hr'],[10,'hr'],[12,'hr']]],
  [1500,[[8,'hr'],[10,'hr'],[12,'hr']]]
 ]
 const MICRODRIP=[
  [50,[[1,'hr'],[2,'hr']]],
  [100,[[2,'hr'],[4,'hr']]],
  [250,[[4,'hr'],[6,'hr'],[8,'hr']]]
 ]
 // Ordered first, then a g to mg ratio when the order is in grams, then what is on hand last.
 function doseRatios(quantity,quantityUnit,have,haveUnit,desired,desiredUnit){
  const r=[{t:[desired,desiredUnit],b:[1,'']}]
  if(desiredUnit==='g'&&haveUnit==='mg')r.push({t:[1000,'mg'],b:[1,'g']})
  r.push({t:[quantity,quantityUnit],b:[have,haveUnit]})
  return r
 }
 const doseCancels=(haveUnit,desiredUnit)=>desiredUnit===haveUnit?haveUnit+' and '+haveUnit:'mg and mg, g and g'

 // ---- Med-Surg (NURS 211). Each chain is written exactly as the course key sets it up. ----
 const O=(v,u)=>({t:[v,u],b:[1,'']}),R=(tv,tu,bv,bu)=>({t:[tv,tu],b:[bv,bu]})
 const MS_DOSE=[
  {title:'Tablets · Adult Care',unit:'tablets',place:'whole',ratios:[O(80,'mg'),R(1,'tablet',20,'mg')],cancels:'mg and mg',
   stem:'The order is for oxycodone extended-release (OxyContin) 80 mg PO twice a day. On hand: OxyContin 20 mg tablets. How many tablets will you give per dose?',
   sense:a=>'Each tablet is 20 mg and the order is 80 mg, so '+a+' fits.'},
  {title:'Liquid dose · Adult Care',unit:'mL',place:'tenth',ratios:[O(250,'mg'),R(5,'mL',125,'mg')],cancels:'mg and mg',
   stem:'The order is for vancomycin 250 mg PO every 12 hr. On hand: vancomycin oral suspension 125 mg/5 mL. How many mL will you give per dose?',
   sense:a=>'There are 125 mg in 5 mL and the order is 250 mg, twice that, so '+a+' fits.'},
  {title:'Injectable dose · Adult Care',unit:'mL',place:'tenth',ratios:[O(80,'mg'),R(10,'mL',100,'mg')],cancels:'mg and mg',
   stem:'The order is for furosemide (Lasix) 80 mg IV every 12 hr. On hand: furosemide 100 mg per 10 mL vial. How many mL will you give per dose?',
   sense:a=>'The vial holds 100 mg in 10 mL, which is 10 mg in each mL. 80 mg is a little less than the whole vial, so '+a+' fits.'},
  {title:'Injectable dose · Adult Care',unit:'mL',place:'tenth',ratios:[O(7500,'units'),R(1,'mL',5000,'units')],cancels:'units and units',
   stem:'The order is for heparin 7,500 units IV bolus now. On hand: heparin 5,000 units/mL. How many mL will you give?',
   sense:a=>'1 mL holds 5,000 units and the order is one and a half times that, so '+a+' fits. Heparin is a high-alert drug: write units out in full and expect a second nurse to double-check.'},
  {title:'Injectable dose · Adult Care',unit:'mL',place:'hundredth',ratios:[O(25,'mg'),R(1,'mL',100,'mg')],cancels:'mg and mg',
   stem:'The order is for meperidine (Demerol) 25 mg IM now for pain. On hand: meperidine 100 mg/mL for injection. How many mL will you give?',
   sense:a=>'1 mL holds 100 mg and the order is a quarter of that, so '+a+' fits. Under 1 mL, measure to the hundredth.'},
  {title:'Injectable dose · Adult Care',unit:'mL',place:'hundredth',ratios:[O(12.5,'mg'),R(1,'mL',50,'mg')],cancels:'mg and mg',
   stem:'The order is for hydroxyzine (Vistaril) 12.5 mg IM now, given with meperidine for pain. On hand: hydroxyzine 50 mg/mL for injection. How many mL will you give?',
   sense:a=>'1 mL holds 50 mg and the order is a quarter of that, so '+a+' fits. Under 1 mL, measure to the hundredth.'},
  {title:'Injectable dose · Adult Care',unit:'mL',place:'tenth',ratios:[O(0.2,'mg'),R(1000,'mcg',1,'mg'),R(1,'mL',400,'mcg')],cancels:'mg and mg, mcg and mcg',
   stem:'The order is for naloxone (Narcan) 0.2 mg IV stat. On hand: naloxone 400 mcg/mL. How many mL will you give?',
   sense:a=>'0.2 mg is 200 mcg. 1 mL holds 400 mcg, so half of it, '+a+', fits. The order and label use different units, so convert first.'},
  {title:'Injectable dose · Adult Care',unit:'mL',place:'tenth',ratios:[O(25,'mg'),R(1,'mL',25,'mg')],cancels:'mg and mg',
   stem:'The order is for meperidine (Demerol) 25 mg IV every 3 hr PRN for pain. On hand: meperidine 25 mg/mL. How many mL will you give?',
   sense:a=>'The order matches what 1 mL holds, so '+a+' fits.'},
  {title:'Reconstitution · Adult Care',unit:'mL',place:'tenth',ratios:[O(250,'mg'),R(1,'g',1000,'mg'),R(2.5,'mL',1,'g')],cancels:'mg and mg, g and g',
   stem:'The order is for cefoperazone (Cefobid) 250 mg IM every 6 hr. On hand: a cefoperazone 1 g vial. Reconstituted with 2 mL of diluent, it makes 2.5 mL of solution. How many mL will you give?',
   sense:a=>'After mixing, 1 g is in 2.5 mL. 250 mg is a quarter of a gram, so a quarter of 2.5 mL: 0.625 mL, which rounds to '+a+'. Use the final volume (2.5 mL), not the diluent you added (2 mL).'}
 ]
 // IVPB setups from the course key with real doses. Ceftriaxone 200 mg and Zosyn 50 mg are left out (see top).
 const MS_IVPB=[
  {say:'cefazolin 1 g IVPB every 8 hr in 100 mL of 0.9% sodium chloride',volume:100,time:[30,'min']},
  {say:'levofloxacin (Levaquin) 750 mg IVPB every 24 hr in 100 mL of 0.9% sodium chloride',volume:100,time:[1,'hr']},
  {say:'vancomycin 1 g IVPB every 12 hr in 250 mL of 0.9% sodium chloride',volume:250,time:[1,'hr']},
  ...[[50,[30,'min']],[50,[1,'hr']],[100,[45,'min']],[150,[30,'min']],[150,[45,'min']],[150,[1,'hr']],[250,[1,'hr']]]
   .map(([volume,time])=>({say:'an IVPB antibiotic in '+volume+' mL of 0.9% sodium chloride',volume,time})),
  // ATI Critical Care item type: a blood product on the pump. Blood is never on these gravity sets.
  ...[[250,[2,'hr']],[280,[4,'hr']],[300,[3,'hr']],[300,[4,'hr']],[325,[3,'hr']],[350,[3,'hr']],[350,[4,'hr']]]
   .map(([volume,time])=>({say:'packed red blood cells (PRBCs) '+volume+' mL IV',volume,time,pumpOnly:true,blood:true}))
 ]
 const fromEntry=e=>{
  const w=da({unit:e.unit,place:e.place,ratios:e.ratios,cancels:e.cancels,sense:e.sense,start:e.start})
  return {...w,source:e.source,place:e.place,unit:e.unit,stem:e.stem,title:e.title}
 }
 // Every drug-and-order pair counts once, plus the course problems written out in full.
 const pickVariant=(r,templ,extra)=>pick(r,[...templ.flatMap(m=>m.orders.map(o=>({m,o}))),...extra.map(e=>({e}))])
 // ---- Fundamentals worksheets (NURS 103/231/LPVN 100) and Eric's class practice, read 2026-12-17. ----
 // Each setup follows the course: order first, label last. Rounding follows each sheet (nearest tenth).
 const CORE_EXTRA={
  solid:[
   {source:'fund',unit:'tablets',place:'whole',ratios:[O(0.1,'g'),R(1000,'mg',1,'g'),R(1,'tablet',100,'mg')],cancels:'g and g, mg and mg',
    stem:'The order is for 0.1 g of a medication PO daily. Pharmacy dispenses 100 mg tablets. How many tablets will you give per dose?',
    sense:a=>'0.1 g is 100 mg, exactly one tablet, so '+a+' fits.'},
   {source:'class',unit:'tablets',place:'whole',ratios:[O(650,'mg'),R(1,'tablet',325,'mg')],cancels:'mg and mg',
    stem:'The order is for 650 mg of a medication PO. On hand: 325 mg tablets. How many tablets will you give per dose?',
    sense:a=>'650 mg is twice 325 mg, so '+a+' fits.'}
  ],
  liquid:[
   {source:'fund',unit:'mL',place:'tenth',ratios:[O(15,'mg'),R(3,'mL',30,'mg')],cancels:'mg and mg',
    stem:'The order is for a liquid oral medication 15 mg PO every 4 hr PRN for sore throat. Pharmacy dispenses 30 mg/3 mL. How many mL will you give per dose?',
    sense:a=>'15 mg is half of 30 mg, so half of 3 mL: '+a+'. "Every 4 hr" is how often, not part of the dose, so it never goes in the setup.'},
   {source:'fund',unit:'mL',place:'tenth',ratios:[O(90,'mg'),R(5,'mL',120,'mg')],cancels:'mg and mg',
    stem:'The order is for 90 mg of liquid cough syrup PO. The label reads 120 mg in 5 mL. How many mL will you give?',
    sense:a=>'90 mg is three quarters of 120 mg, so three quarters of 5 mL: 3.75, which rounds to '+a+'.'},
   {source:'fund',unit:'mL',place:'tenth',ratios:[O(600,'mg'),R(5,'mL',400,'mg')],cancels:'mg and mg',
    stem:'The order is for erythromycin suspension 600 mg PO every 6 hr. On hand: erythromycin 400 mg per 5 mL. How many mL will you give per dose?',
    sense:a=>'600 mg is one and a half times 400 mg, so 1.5 × 5 mL: '+a+'.'},
   {source:'fund',unit:'mL',place:'tenth',ratios:[O(8,'mg'),R(1000,'mcg',1,'mg'),R(5,'mL',4000,'mcg')],cancels:'mg and mg, mcg and mcg',
    stem:'The order is for ondansetron (Zofran) 8 mg PO before chemotherapy. The label reads ondansetron 4,000 mcg/5 mL. How many mL will you give per dose?',
    sense:a=>'4,000 mcg is 4 mg, so the label is 4 mg in 5 mL. 8 mg is twice that: '+a+'. Convert first so the order and the label use the same unit.'},
   {source:'fund',unit:'mL',place:'tenth',ratios:[O(0.5,'g'),R(1000,'mg',1,'g'),R(5,'mL',250,'mg')],cancels:'g and g, mg and mg',
    stem:'The order is for cefaclor (Ceclor) 0.5 g PO. On hand: cefaclor oral suspension 250 mg per 5 mL. How many mL will you give per dose?',
    sense:a=>'0.5 g is 500 mg, twice 250 mg, so twice 5 mL: '+a+'.'},
   {source:'fund',unit:'tsp',place:'tenth',ratios:[O(150,'mg'),R(5,'mL',125,'mg'),R(1,'tsp',5,'mL')],cancels:'mg and mg, mL and mL',
    stem:'The order is for amoxicillin/clavulanate (Augmentin) 150 mg PO. On hand: Augmentin oral suspension 125 mg/5 mL. How many teaspoons will you give per dose?',
    sense:a=>'150 mg is 6 mL of this suspension, and 1 tsp is 5 mL, so '+a+'. The question asks for teaspoons, so one more factor carries mL to tsp.'}
  ],
  injectable:[
   {source:'fund',unit:'mL',place:'tenth',ratios:[O(0.5,'mg'),R(1000,'mcg',1,'mg'),R(1,'mL',400,'mcg')],cancels:'mg and mg, mcg and mcg',
    stem:'The order is for atropine 0.5 mg. On hand: atropine sulfate injection 400 mcg/mL (0.4 mg/mL). How many mL will you give?',
    sense:a=>'0.5 mg is 500 mcg. 1 mL holds 400 mcg, so a little more than 1 mL: 1.25, which rounds to '+a+'.'},
   {source:'fund',unit:'mL',place:'tenth',ratios:[O(250,'mg'),R(1,'g',1000,'mg'),R(2.5,'mL',1,'g')],cancels:'mg and mg, g and g',
    stem:'The order is for cefoperazone (Cefobid) 250 mg IM every 6 hr. On hand: a 1 g vial. Reconstituted with 2 mL of diluent, it makes 2.5 mL of solution. How many mL will you give?',
    sense:a=>'After mixing, 1 g is in 2.5 mL. 250 mg is a quarter of that: 0.625 mL, which rounds to '+a+'. Use the final volume, not the diluent.'}
  ]
 }
 // Bag time. Exception 2: start with the volume you have, and the ordered rate flips.
 // Answers round to the tenth; a key that cuts off instead (500 mL at 75 mL/hr written as 6.6) is accepted too.
 function bagProblem(volume,rate,stem,source){
  const raw=clean(volume/rate),cut=Math.floor(clean(raw*10))/10,rounded=roundTo(raw,'tenth')
  let h=Math.floor(raw),min=Math.round((raw-h)*60);if(min===60){h++;min=0}
  const clock=h+' hr'+(min?' '+min+' min':'')
  const w=da({unit:'hr',place:'tenth',ratios:[O(volume,'mL'),R(1,'hr',rate,'mL')],cancels:'mL and mL',start:'Start with the volume in the bag',
   sense:a=>num(volume)+' mL at '+rate+' mL/hr lasts '+clock+(min?', which is '+a+' as a decimal.':'.')+(cut!==rounded?' Some answer keys cut it off at '+format(cut)+' instead of rounding. The game accepts either. Ask your instructor which they want.':'')})
  return {...w,source,place:'tenth',unit:'hr',stem,alsoAccept:cut!==rounded?[cut]:[]}
 }

 const BUILD={
  solid(r){
   const v=pickVariant(r,SOLID,CORE_EXTRA.solid)
   if(v.e)return fromEntry(v.e)
   const m=v.m,desired=v.o,unit=plural(2,m.form)
   const w=da({unit,place:'whole',ratios:doseRatios(1,m.form,m.have,'mg',desired,m.unit),cancels:doseCancels('mg',m.unit),
    sense:a=>'Each '+m.form+' is '+num(m.have)+' mg and the order is '+num(toMg(desired,m.unit))+' mg, so '+a+' fits.'})
   return {...w,source:m.source,place:'whole',unit,
    stem:'The order is for '+m.drug+' '+num(desired)+' '+m.unit+' '+m.when+'. On hand: '+m.drug+' '+num(m.have)+' mg per '+m.form+'. How many '+unit+' will you give per dose?'}
  },
  liquid(r){
   const v=pickVariant(r,LIQUID,CORE_EXTRA.liquid)
   if(v.e)return fromEntry(v.e)
   const m=v.m,desired=v.o
   const w=da({unit:'mL',place:'tenth',ratios:doseRatios(m.per,'mL',m.have,'mg',desired,m.unit),cancels:doseCancels('mg',m.unit),
    sense:a=>'There are '+num(m.have)+' mg in '+m.per+' mL and the order is '+num(toMg(desired,m.unit))+' mg, so '+a+' fits.'})
   return {...w,source:m.source,place:'tenth',unit:'mL',
    stem:'The order is for '+m.drug+' '+num(desired)+' '+m.unit+' '+m.when+'. On hand: '+m.label+' '+num(m.have)+' mg/'+m.per+' mL. How many mL will you give per dose?'}
  },
  injectable(r){
   const v=pickVariant(r,INJECT,CORE_EXTRA.injectable)
   if(v.e)return fromEntry(v.e)
   const m=v.m,desired=v.o
   const w=da({unit:'mL',place:'tenth',ratios:doseRatios(1,'mL',m.have,m.unit,desired,m.unit),cancels:doseCancels(m.unit,m.unit),
    sense:a=>'There are '+num(m.have)+' '+m.unit+' in 1 mL and the order is '+num(desired)+' '+m.unit+', so '+a+' fits.'})
   return {...w,source:m.source,place:'tenth',unit:'mL',
    stem:'The order is for '+m.drug+' '+num(desired)+' '+m.unit+' '+m.when+'. On hand: '+m.label+' '+num(m.have)+' '+m.unit+'/mL. How many mL will you give per dose?'}
  },
  weight(r){
   // Weights are capped so the worked dose stays inside the usual maximum for each drug:
   // cefixime 88 lb (40 kg) is 320 mg/day, under the 400 mg/day ceiling; ketorolac 110 lb
   // (50 kg) is 25 mg, under the 30 mg single-dose ceiling.
   const cefixime=r()<0.5,lb=pick(r,cefixime?[11,22,33,44,55,66,77,88]:[22,33,44,55,66,77,88,99,110]),kg=clean(lb/2.2)
   const w=cefixime?da({unit:'mL',place:'tenth',
     ratios:[{t:[8,'mg'],b:[1,'kg per day']},{t:[1,'kg'],b:[2.2,'lb']},{t:[lb,'lb'],b:[1,'']},{t:[1,'day'],b:[2,'doses']},{t:[5,'mL'],b:[100,'mg']}],
     cancels:'mg and mg, kg and kg, lb and lb, day and day',
     sense:a=>num(lb)+' lb is '+num(kg)+' kg. 8 mg/kg/day is '+num(clean(8*kg))+' mg a day, or '+num(clean(4*kg))+' mg per dose. At 100 mg in 5 mL, '+a+' per dose fits.'})
    :da({unit:'mL',place:'tenth',
     ratios:[{t:[0.5,'mg'],b:[1,'kg']},{t:[1,'kg'],b:[2.2,'lb']},{t:[lb,'lb'],b:[1,'']},{t:[1,'mL'],b:[30,'mg']}],
     cancels:'mg and mg, kg and kg, lb and lb',
     sense:a=>num(lb)+' lb is '+num(kg)+' kg. 0.5 mg/kg is '+num(clean(0.5*kg))+' mg. At 30 mg in 1 mL, '+a+' fits.'})
   return {...w,source:'module',place:'tenth',unit:'mL',child:true,
    stem:cefixime?'The order is for cefixime 8 mg/kg/day PO, divided equally every 12 hr, for a child who weighs '+num(lb)+' lb. On hand: cefixime suspension 100 mg/5 mL. How many mL will you give per dose?'
     :'The order is for ketorolac 0.5 mg/kg IV bolus every 6 hr for a child who weighs '+num(lb)+' lb. On hand: ketorolac injection 30 mg/mL. How many mL will you give per dose?'}
  },
  pump(r){
   const row=pick(r,PUMP_VOLUMES),volume=row[0],time=pick(r,row[1])
   const inMin=time[1]==='min'
   const w=da({unit:'mL/hr',place:'whole',
    ratios:inMin?[{t:[volume,'mL'],b:[time[0],'min']},{t:[60,'min'],b:[1,'hr']}]:[{t:[volume,'mL'],b:[time[0],'hr']}],
    cancels:inMin?'min and min':'',
    sense:a=>num(volume)+' mL over '+time[0]+' '+time[1]+' works out to '+a+'.'})
   return {...w,source:'module',place:'whole',unit:'mL/hr',
    stem:'The order is for '+pick(r,FLUIDS)+' '+num(volume)+' mL IV to infuse over '+time[0]+' '+time[1]+'. What rate in mL/hr will you set on the IV pump?'}
  },
  drip(r){
   const factor=r()<0.18?60:pick(r,[10,15,20])
   const row=pick(r,factor===60?MICRODRIP:MACRODRIP),volume=row[0],time=pick(r,row[1])
   const inHr=time[1]==='hr'
   const w=da({unit:'gtt/min',place:'whole',
    // Drop factor last, as the NURS 211 key writes it: it is the equipment on hand (rule 4).
    ratios:[{t:[volume,'mL'],b:[time[0],time[1]]},...(inHr?[{t:[1,'hr'],b:[60,'min']}]:[]),{t:[factor,'gtt'],b:[1,'mL']}],
    cancels:inHr?'hr and hr, mL and mL':'mL and mL',
    sense:a=>num(volume)+' mL over '+time[0]+' '+time[1]+' with '+factor+' drops in each mL works out to '+a+'. You cannot count part of a drop.'})
   return {...w,source:'module',place:'whole',unit:'gtt/min',
    stem:'The order is for '+pick(r,FLUIDS)+' '+num(volume)+' mL IV to infuse over '+time[0]+' '+time[1]+'. The manual IV tubing has a drop factor of '+factor+' gtt/mL. How many gtt/min will you set?'}
  },
  convert(r){
   const kinds=[
    {from:'lb',to:'kg',values:[22,26,38,44,88,99,110,121,132,143,152.6,154,165,175.4,176,187,198,209,220,231,242,250],ratio:{t:[1,'kg'],b:[2.2,'lb']},stem:v=>v<70?'A child weighs '+num(v)+' lb. What weight in kg will you record?':'Your patient weighs '+num(v)+' lb. What weight in kg will you record?'},
    {from:'g',to:'mg',values:[0.125,0.25,0.5,0.75,1,1.5,2,2.5,3],ratio:{t:[1000,'mg'],b:[1,'g']},stem:v=>'The order is for '+num(v)+' g of a medication. How many mg is this?'},
    {from:'mg',to:'mcg',values:[0.125,0.2,0.25,0.3,0.4,0.5,0.6,1,1.25,2.5],ratio:{t:[1000,'mcg'],b:[1,'mg']},stem:v=>'The order is for '+num(v)+' mg of a medication. How many mcg is this?'},
    {from:'tsp',to:'mL',values:[0.5,1,1.5,2,2.5,3,4,4.5,5],ratio:{t:[5,'mL'],b:[1,'tsp']},stem:v=>'The dose is '+num(v)+' tsp of liquid medication. How many mL is this?'},
    {from:'tbsp',to:'mL',values:[0.5,1,1.5,2,2.5,3],ratio:{t:[15,'mL'],b:[1,'tbsp']},stem:v=>'The dose is '+num(v)+' tbsp of liquid medication. How many mL is this?'},
    {from:'oz',to:'mL',values:[2,3,4,6,8,10,12,16,20,24,30,60],ratio:{t:[30,'mL'],b:[1,'oz']},stem:v=>'Your patient drank '+num(v)+' oz of juice. How many mL will you record?'},
    {from:'L',to:'mL',values:[0.25,0.5,0.75,1,1.25,1.5,2,2.5,3],ratio:{t:[1000,'mL'],b:[1,'L']},stem:v=>'The order is for '+num(v)+' L of IV fluid. How many mL is this?'},
    // From the course conversions sheet: 3 tsp = 1 tbsp, 1 oz = 2 tbsp, 1 cup = 240 mL.
    {from:'tbsp',to:'tsp',values:[0.5,1,1.5,2,2.5,3,4,5],ratio:R(3,'tsp',1,'tbsp'),stem:v=>'You have '+num(v)+' tbsp of medication. How many tsp is this?'},
    {from:'oz',to:'tbsp',values:[0.5,1,1.5,2,3,4],ratio:R(2,'tbsp',1,'oz'),stem:v=>'You have '+num(v)+' oz of liquid. How many tbsp is this?'},
    {from:'cup',to:'mL',values:[0.25,0.5,0.75,1,1.5,2],ratio:R(240,'mL',1,'cup'),stem:v=>'Your patient drank '+num(v)+' '+(v===1?'cup':'cups')+' of water. How many mL will you record?'},
    {from:'cup',to:'tsp',values:[0.25,0.5,1,1.5,2],ratios:[R(240,'mL',1,'cup'),R(1,'tsp',5,'mL')],stem:v=>'How many tsp are in '+num(v)+' '+(v===1?'cup':'cups')+'?'}
   ]
   const k=pick(r,kinds),v=pick(r,k.values),rs=k.ratios||[k.ratio]
   const w=da({unit:k.to,place:'tenth',ratios:[{t:[v,k.from],b:[1,'']},...rs],
    cancels:[k.from,...rs.slice(0,-1).map(x=>x.t[1])].map(u=>u+' and '+u).join(', '),
    start:'Start with the amount you were given',
    sense:a=>(rs.length>1?'The facts used are ':'The fact used is ')+rs.map(x=>side(x.t)+' = '+side(x.b)).join(' and ')+', so '+num(v)+' '+k.from+' is '+a+'.'})
   return {...w,source:'class',place:'tenth',unit:k.to,stem:k.stem(v)}
  },
  // Intake practices what the course sheets test: ice counts as half (conversions sheet: 1 cup of
  // ice = 4 oz), solid food does not count, and hourly items and an IV multiply by the shift length.
  intake(r){
   const h=pick(r,[8,10,12]),cupWord=n=>n===1?'cup':'cups'
   const item=(n,unit,by,what)=>({say:num(n)+' '+(unit==='cup'?cupWord(n):unit)+' of '+what,work:num(n)+' '+(unit==='cup'?cupWord(n):unit)+' × '+by+' mL / 1 '+unit+' = '+num(clean(n*by))+' mL',mL:clean(n*by)})
   const counted=[
    ()=>item(pick(r,[4,5,6,8,10,12]),'oz',30,pick(r,['water','juice','tea','apple juice'])),
    ()=>item(pick(r,[1,1.5,2]),'cup',240,pick(r,['broth','milk','coffee','prune juice'])),
    ()=>item(pick(r,[2,3,4,6]),'tbsp',15,pick(r,['Jello','gelatin'])),
    ()=>{const n=pick(r,[0.5,1,1.5,2]);return {say:num(n)+' '+cupWord(n)+' of ice',work:num(n)+' '+cupWord(n)+' of ice × 120 mL / 1 cup of ice = '+num(n*120)+' mL. Ice counts as half: 1 cup of ice = 4 oz.',mL:n*120}},
    ()=>{const n=pick(r,[3,4,5,6]);return {say:n+' tsp of ice cream',work:n+' tsp × 5 mL / 1 tsp = '+n*5+' mL. Ice cream melts, so it counts.',mL:n*5}},
    ()=>{const n=pick(r,[25,50,75,100]);return {say:'an IV running at '+n+' mL/hr for the whole shift',work:n+' mL/hr × '+h+' hr = '+n*h+' mL',mL:n*h}},
    ()=>{const n=pick(r,[1,2]),d=h/2;return {say:n+' tbsp of liquid medication every 2 hr',work:'Every 2 hr for '+h+' hr is '+d+' doses: '+d+' × '+n+' tbsp × 15 mL = '+d*n*15+' mL',mL:d*n*15}},
    ()=>{const n=pick(r,[30,35,60,120]);return {say:n+' mL of liquid medication',work:n+' mL is already in mL',mL:n}}
   ]
   const items=shuffled(r,counted).slice(0,2+Math.floor(r()*3)).map(f=>f())
   if(r()<0.5)items.push({say:pick(r,['half of a turkey sandwich','3 tbsp of cake','2 tbsp of cherry pie','a half cup of macaroni and cheese']),work:'Does not count. Only what is liquid at room temperature goes in intake.',mL:0})
   const list=shuffled(r,items),raw=list.reduce((sum,i)=>sum+i.mL,0)
   return {raw,source:'class',place:'whole',unit:'mL',
    stem:'During '+(h===8?'an ':'a ')+h+'-hour shift, the patient took in '+listed(list.map(i=>i.say))+'. What total intake in mL will you record?',
    steps:[{label:'What unit are you solving for?',text:'Total mL. Change each item to mL so the other units cancel. Skip anything that is not liquid at room temperature.'},
     ...list.map((i,n)=>({label:'Item '+(n+1),text:i.work})),
     {label:'Add them up',text:list.filter(i=>i.mL).map(i=>num(i.mL)).join(' + ')+' = '+num(raw)+' mL'},
     {label:'Round as directed',text:'Nearest whole number: '+format(roundTo(raw,'whole'))+' mL.'}]}
  },
  // Fundamentals sheet #10: an insulin drip ordered in units/hr, set on the pump in mL/hr.
  insulin(r){
   const u=pick(r,[2,3,4,5,6,7,8,10,12,15,20])
   const w=da({unit:'mL/hr',place:'tenth',ratios:[R(u,'units',1,'hr'),R(250,'mL',100,'units')],cancels:'units and units',
    sense:a=>'The bag has 100 units in 250 mL, which is 0.4 units in each mL. '+u+' units/hr takes '+a+'. Insulin is a high-alert drug: expect an independent double-check.'})
   return {...w,source:'fund',place:'tenth',unit:'mL/hr',
    stem:'A patient is receiving an IV insulin infusion at '+u+' units/hr. The bag holds 100 units of insulin in 250 mL of 0.9% sodium chloride. At what rate in mL/hr will you set the pump?'}
  },
  // ATI Critical Care item type, written in new words: a mcg/kg/min order set on the pump in mL/hr.
  // Nitroprusside 50 mg in 250 mL D5W is 200 mcg in each mL.
  'ms-titrate'(r){
   const dose=pick(r,[0.5,1,1.5,2,2.5,3,4,5]),kg=pick(r,[50,52,55,57,60,62,65,68,70,72,75,80,85,90,95,100])
   const w=da({unit:'mL/hr',place:'tenth',
    ratios:[R(dose,'mcg',1,'kg per min'),O(kg,'kg'),R(60,'min',1,'hr'),R(1,'mg',1000,'mcg'),R(250,'mL',50,'mg')],
    cancels:'kg and kg, min and min, mcg and mcg, mg and mg',
    sense:a=>num(dose)+' mcg/kg/min × '+kg+' kg is '+num(clean(dose*kg))+' mcg every minute, '+num(clean(dose*kg*60))+' mcg an hour. The bag holds 200 mcg in each mL, so '+a+'.'})
   return {...w,source:'ati',place:'tenth',unit:'mL/hr',
    stem:'Nitroprusside is ordered at '+num(dose)+' mcg/kg/min by continuous IV infusion for a client who weighs '+kg+' kg. On hand: nitroprusside 50 mg in 250 mL D5W. At what rate in mL/hr will you set the pump?'}
  },
  // NURS 104 Practice #2, questions 6 and 7: how long until the bag runs out.
  bag(r){
   const volume=pick(r,[200,250,300,400,450,500,600,700,750,800,900,1000]),rate=pick(r,[50,60,75,80,100,120,125,150,200])
   return bagProblem(volume,rate,'There is '+num(volume)+' mL left in the IV bag. The IV is running at '+rate+' mL/hr. How many hours until the bag runs out?','class')
  },
  'ms-dose'(r){
   const m=pick(r,MS_DOSE)
   const w=da({unit:m.unit,place:m.place,ratios:m.ratios,cancels:m.cancels,sense:m.sense})
   return {...w,source:'medsurg',place:m.place,unit:m.unit,stem:m.stem,title:m.title}
  },
  'ms-ivpb'(r){
   const s=pick(r,MS_IVPB),inMin=s.time[1]==='min',perHr=clean(s.volume/(inMin?s.time[0]/60:s.time[0]))
   // Gravity drip only where it stays countable: up to 250 mL/hr and 85 gtt/min.
   const factors=[10,15,20].filter(f=>perHr<=250&&perHr*f/60<=85)
   if(s.pumpOnly||r()<0.5||!factors.length){
    const w=da({unit:'mL/hr',place:'whole',
     ratios:inMin?[R(s.volume,'mL',s.time[0],'min'),R(60,'min',1,'hr')]:[R(s.volume,'mL',s.time[0],'hr')],
     cancels:inMin?'min and min':'',
     sense:a=>num(s.volume)+' mL over '+s.time[0]+' '+s.time[1]+' works out to '+a+'.'+(s.blood?' A unit of blood has to finish within 4 hours of starting.':'')})
    return {...w,source:s.blood?'ati':'medsurg',place:'whole',unit:'mL/hr',title:s.blood?'Blood transfusion rate · Adult Care':'IVPB pump rate · Adult Care',
     stem:'The order is for '+s.say+' to infuse over '+s.time[0]+' '+s.time[1]+'. At what rate in mL/hr will you set the pump?'}
   }
   const f=pick(r,factors)
   const w=da({unit:'gtt/min',place:'whole',
    ratios:[R(s.volume,'mL',s.time[0],s.time[1]),...(inMin?[]:[R(1,'hr',60,'min')]),R(f,'gtt',1,'mL')],
    cancels:inMin?'mL and mL':'hr and hr, mL and mL',
    sense:a=>num(s.volume)+' mL over '+s.time[0]+' '+s.time[1]+' with '+f+' drops in each mL works out to '+a+'. You cannot count part of a drop.'})
   return {...w,source:'medsurg',place:'whole',unit:'gtt/min',title:'IVPB drip rate · Adult Care',
    stem:'The order is for '+s.say+' to infuse over '+s.time[0]+' '+s.time[1]+'. The drip factor of the tubing is '+f+' gtt/mL. At what rate in gtt/min will you run it?'}
  },
  // NURS 211 questions 10b and 11b. Safe parameters are the course's own. Weights vary, so
  // some orders come out safe and some do not, which is the point of the check.
  'ms-safe'(r){
   const lev=r()<0.5
   const lb=pick(r,lev?[132,143,150,155,160,165,176,187,198,209,220]:[143,154,165,176,187,198,209,220,242,264,286,308])
   const kg=clean(lb/2.2),hi=lev?10:25,lo=lev?null:15,ordered=lev?750:2000
   const max=clean(kg*hi),min=lo?clean(kg*lo):null
   const w=da({unit:'mg/day',place:'tenth',start:'Start with the client\'s weight',
    ratios:[O(lb,'lb'),R(1,'kg',2.2,'lb'),R(hi,'mg',1,'kg per day')],cancels:'lb and lb, kg and kg',
    sense:()=>''})
   const safe=ordered<=roundTo(max,'tenth')+1e-9&&(min==null||ordered>=roundTo(min,'tenth')-1e-9)
   const low=min!=null&&ordered<roundTo(min,'tenth')-1e-9
   const steps=w.steps.slice(0,-1)
   steps.push({label:'Find the ordered daily dose',text:lev?'750 mg every 24 hr is one dose a day: 750 mg/day.':'1 g every 12 hr is 2 doses a day: 1,000 mg × 2 = 2,000 mg/day.'})
   steps.push({label:'Is the order safe?',text:(lev
     ?'Max safe: '+num(roundTo(max,'tenth'))+' mg/day. Ordered: 750 mg/day. '
     :'Safe range: '+num(roundTo(min,'tenth'))+' to '+num(roundTo(max,'tenth'))+' mg/day ('+num(kg)+' kg × 15 and × 25). Ordered: 2,000 mg/day. ')+
     (safe?'The order is within safe parameters. Give it.'
      :low?'That is BELOW the safe range: the dose may be too low to work. Hold it and call the provider.'
      :'That is MORE than the safe dose. Hold it and call the provider.')})
   return {raw:w.raw,chain:w.chain,steps,source:'medsurg',place:'tenth',unit:'mg/day',safe,
    stem:lev?'The order is for levofloxacin (Levaquin) 750 mg IVPB every 24 hr. The client weighs '+num(lb)+' lb. Safe dose: 10 mg/kg/day. What is the maximum safe dose in mg/day? Then decide if the order is safe.'
     :'The order is for vancomycin 1 g IVPB every 12 hr. The client weighs '+num(lb)+' lb. Safe range: 15 to 25 mg/kg/day. What is the maximum safe dose in mg/day? Then decide if the order is within the safe range.'}
  },
  // NURS 211 questions 12 and 13.
  'ms-bag'(r){
   const volume=pick(r,[500,1000]),rate=pick(r,[50,60,75,80,100,125,150])
   const fluid=volume===1000&&r()<0.5?'D5 0.45% NS with 20 mEq KCl':pick(r,['D5 0.45% NS','0.9% NS','lactated Ringer\'s'])
   return bagProblem(volume,rate,'The order is for '+fluid+' to run at '+rate+' mL/hr IV. On hand: a '+num(volume)+' mL bag of '+fluid+'. How many hours will this bag last?','medsurg')
  }
 }

 function make(type,seed){
  if(!BUILD[type])throw new Error('Unknown problem type: '+type)
  const p=BUILD[type](rng(seed))
  return {type,seed,title:p.title||TITLES[type],stem:p.stem,roundLine:LINE[p.place],place:p.place,unit:p.unit,answer:roundTo(p.raw,p.place),raw:p.raw,steps:p.steps,chain:p.chain||[],child:!!p.child,source:p.source,alsoAccept:p.alsoAccept||[],safe:p.safe}
 }

 // A short fingerprint of a problem, so a round can tell problems it has already served.
 function key(type,seed){
  const s=type+'|'+make(type,seed).stem
  let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}
  return (h>>>0).toString(36)
 }
 const RECENT_MAX=400
 // Every type of the level once, the extra slots go to the types with the lowest first-try rate
 // (never tried counts lowest). New problems every visit: stats._recent remembers the last 400
 // problems served (the page saves stats with the rest of its progress) and each slot takes a
 // problem not in that list. When a small pool has nothing new left, it takes the one seen longest ago.
 function buildRound(seed,stats,size=10,level='core'){
  const list=LEVELS[level]
  if(!list)throw new Error('Unknown level: '+level)
  const r=rng(seed),s=stats||{}
  const rate=t=>s[t]?.seen>0?(s[t].right||0)/s[t].seen:-1
  const weakest=shuffled(r,list).sort((a,b)=>rate(a)-rate(b))
  const types=ANCHORS[level].slice()
  for(let i=0;types.length<size;i++)types.push(weakest[i%weakest.length])
  const recent=Array.isArray(s._recent)?s._recent:[]
  const age=new Map(recent.map((k,i)=>[k,i]))
  const seeds=new Set(),used=new Set()
  const plan=shuffled(r,types.slice(0,size)).map(type=>{
   let best=null,bestAge=Infinity
   for(let tries=0;tries<80;tries++){
    let n;do n=Math.floor(r()*4294967296)>>>0;while(!n||seeds.has(n))
    const k=key(type,n)
    if(used.has(k))continue
    const a=age.has(k)?age.get(k):-1
    if(a<0){best={type,seed:n,k};break}
    if(a<bestAge){bestAge=a;best={type,seed:n,k}}
   }
   if(!best){let n;do n=Math.floor(r()*4294967296)>>>0;while(!n||seeds.has(n));best={type,seed:n,k:key(type,n)}}
   seeds.add(best.seed);used.add(best.k)
   return {type:best.type,seed:best.seed}
  })
  if(stats)stats._recent=recent.filter(k=>!used.has(k)).concat([...used]).slice(-RECENT_MAX)
  return plan
 }

 return {TYPES,TITLES,LEVELS,roundTo,format,amount,check,make,buildRound}
})
