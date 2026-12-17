const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../clc-n7q4x2/dose-math.js');

test('roundTo is half up and safe at decimal edges',()=>{
  assert.equal(D.roundTo(37.5,'whole'),38);
  assert.equal(D.roundTo(133.333333,'whole'),133);
  assert.equal(D.roundTo(1.25,'tenth'),1.3);
  assert.equal(D.roundTo(1.34,'tenth'),1.3);
  assert.equal(D.roundTo(1.38,'tenth'),1.4);
  assert.equal(D.roundTo(0.745,'hundredth'),0.75);
  assert.equal(D.roundTo(0.746,'hundredth'),0.75);
  assert.equal(D.roundTo(0.743,'hundredth'),0.74);
});

test('format uses a leading zero and no trailing zero',()=>{
  assert.equal(D.format(0.8),'0.8');assert.equal(D.format(5),'5');
  assert.equal(D.format(1.50),'1.5');assert.equal(D.format(1000),'1000');
});

test('check accepts the right value in the right format only',()=>{
  const p={answer:0.8,place:'tenth'};
  assert.equal(D.check(p,'0.8').right,true);
  assert.equal(D.check(p,' 0.8 ').right,true);
  assert.equal(D.check(p,'0.8 mL').right,true);
  assert.equal(D.check(p,'.8').reason,'format');
  assert.equal(D.check(p,'0.80').reason,'format');
  assert.equal(D.check(p,'0,8').reason,'not-a-number');
  assert.equal(D.check(p,'abc').reason,'not-a-number');
  assert.equal(D.check(p,'').reason,'not-a-number');
  assert.equal(D.check(p,null).reason,'not-a-number');
  assert.equal(D.check(p,'-0.8').reason,'not-a-number');
  assert.equal(D.check(p,'0.9').reason,'value');
  assert.equal(D.check(p,'0.9').right,false);
  assert.equal(D.check({answer:1000,place:'whole'},'1,000').right,true);
  assert.equal(D.check({answer:38,place:'whole'},'38 gtt/min').right,true);
  assert.equal(D.check({answer:5,place:'tenth'},'5.0').reason,'format');
  assert.ok(D.check(p,'.8').hint&&D.check(p,'abc').hint);
});

test('every type builds valid problems across 2,000 seeds',()=>{
  // December 17: Adult Care types (ms-*) and two new NURS 104 types joined; the original eight stay first.
  assert.deepEqual(D.TYPES.slice(0,8),['solid','liquid','injectable','weight','pump','drip','convert','intake']);
  assert.deepEqual(D.LEVELS.core,['solid','liquid','injectable','weight','pump','drip','convert','intake','bag','insulin']);
  assert.ok(D.LEVELS.medsurg.every(t=>t.startsWith('ms-')&&D.TYPES.includes(t)));
  for(const type of D.TYPES)for(let seed=1;seed<=2000;seed++){
    const p=D.make(type,seed);
    assert.equal(p.type,type);assert.equal(p.seed,seed);
    assert.ok(p.stem&&p.roundLine&&p.unit&&p.title,type+' '+seed);
    assert.ok(Number.isFinite(p.answer)&&p.answer>0,type+' '+seed);
    assert.equal(p.answer,D.roundTo(p.raw,p.place));
    assert.ok(p.steps.length>=3);
    for(const s of p.steps)assert.ok(s.label&&s.text);
    const tail=(p.steps.at(-2).text+' '+p.steps.at(-1).text).replaceAll(',','');
    assert.ok(tail.includes(D.format(p.answer)),type+' '+seed+' steps end on the answer');
    assert.ok(!/[–—]/.test(JSON.stringify(p)),'no dashes');
    assert.ok(!/NaN|undefined|Infinity/.test(JSON.stringify(p)),type+' '+seed+' clean text');
    if(type==='solid')assert.ok(Number.isInteger(p.raw)&&p.raw<=3);
    assert.equal(typeof p.child,'boolean');
    assert.ok(['module','class','fund','medsurg','ati'].includes(p.source),type+' '+seed+' source');
    assert.ok(!/NURS|LPVN|Med-Surg/.test(p.stem+p.title),type+' '+seed+' no course names in player text');
    assert.equal(D.check(p,D.format(p.answer)).right,true);
  }
});

test('same seed gives the same problem and seeds give variety',()=>{
  for(const type of D.TYPES){
    assert.deepEqual(D.make(type,77),D.make(type,77));
    const stems=new Set();for(let s=1;s<=200;s++)stems.add(D.make(type,s).stem);
    assert.ok(stems.size>=6,type+' has '+stems.size+' different problems');
  }
  assert.throws(()=>D.make('nope',1));
});

test('known examples from the source work out',()=>{
  const find=(type,pred)=>{for(let s=1;s<5000;s++){const p=D.make(type,s);if(pred(p))return p}};
  assert.equal(find('drip',p=>/1,500 mL/.test(p.stem)&&/10 hr/.test(p.stem)&&/15 gtt/.test(p.stem)).answer,38);
  assert.equal(find('pump',p=>/ 100 mL/.test(p.stem)&&/45 min/.test(p.stem)).answer,133);
  assert.equal(find('pump',p=>/ 500 mL/.test(p.stem)&&/4 hr/.test(p.stem)).answer,125);
  assert.equal(find('injectable',p=>/8,000 units/.test(p.stem)).answer,0.8);
  assert.equal(find('injectable',p=>/methylprednisolone 60 mg/.test(p.stem)).answer,1.5);
  assert.equal(find('weight',p=>/cefixime/.test(p.stem)&&/22 lb/.test(p.stem)).answer,2);
  assert.equal(find('weight',p=>/ketorolac/.test(p.stem)&&/66 lb/.test(p.stem)).answer,0.5);
  assert.equal(find('liquid',p=>/acetaminophen 320 mg/.test(p.stem)).answer,10);
  assert.equal(find('liquid',p=>/amoxicillin 0.25 g/.test(p.stem)).answer,5);
  assert.equal(find('solid',p=>/phenytoin 0.2 g/.test(p.stem)).answer,2);
  assert.equal(find('solid',p=>/tolbutamide 1.5 g/.test(p.stem)).answer,3);
  assert.equal(find('convert',p=>/250 lb/.test(p.stem)).answer,113.6);
  assert.equal(find('convert',p=>/4.5 tsp/.test(p.stem)).answer,22.5);
  assert.equal(find('convert',p=>/60 oz/.test(p.stem)).answer,1800);
});

test('course worksheet answers come out of the game (December 17)',()=>{
  const find=(type,pred)=>{for(let s=1;s<300000;s++){const p=D.make(type,(s*2654435761)>>>0);if(pred(p))return p}};
  const eq=(type,pred,want)=>{const p=find(type,pred);assert.ok(p,type+' example missing');assert.equal(p.answer,want,p.stem);assert.ok(D.check(p,D.format(want)).right)};
  eq('liquid',p=>/15 mg PO every 4 hr PRN/.test(p.stem),1.5);
  eq('liquid',p=>/Zofran\) 8 mg/.test(p.stem),10);
  eq('liquid',p=>/Augmentin\) 150 mg/.test(p.stem),1.2);
  eq('injectable',p=>/atropine 0.5 mg/.test(p.stem),1.3);
  eq('insulin',p=>/at 20 units\/hr/.test(p.stem),50);
  eq('convert',p=>/weighs 175.4 lb/.test(p.stem),79.7);
  eq('convert',p=>/tsp are in 1 cup\?/.test(p.stem),48);
  eq('ms-dose',p=>/naloxone/.test(p.stem),0.5);
  eq('ms-dose',p=>/cefoperazone/.test(p.stem),0.6);
  eq('ms-safe',p=>/Levaquin/.test(p.stem)&&/155 lb/.test(p.stem),704.5);
  eq('ms-ivpb',p=>/vancomycin 1 g/.test(p.stem)&&/10 gtt/.test(p.stem),42);
  eq('ms-titrate',p=>/at 4 mcg\/kg\/min/.test(p.stem)&&/57 kg/.test(p.stem),68.4);
  const bag=find('ms-bag',p=>/75 mL\/hr/.test(p.stem)&&/500 mL bag/.test(p.stem));
  assert.equal(bag.answer,6.7);assert.ok(D.check(bag,'6.6').right&&D.check(bag,'6.7').right&&!D.check(bag,'6.5').right);
});

test('new problems every visit: a round skips problems served recently',()=>{
  const stats={},seen=new Set();let repeats=0;
  for(let v=1;v<=8;v++)for(const x of D.buildRound(v*7+3,stats))
   {const st=D.make(x.type,x.seed).stem;if(seen.has(st))repeats++;seen.add(st)}
  assert.ok(Array.isArray(stats._recent)&&stats._recent.length<=400);
  assert.ok(repeats<=8,'only small pools may repeat in 8 visits, got '+repeats);
});

test('a round has 10 challenges, every type once, extras on weak types',()=>{
  const r=D.buildRound(5,{});assert.equal(r.length,10);
  for(const t of D.LEVELS.core.slice(0,8))assert.ok(r.some(x=>x.type===t),t+' in every round');
  assert.ok(r.every(x=>D.LEVELS.core.includes(x.type)),'NURS 104 round stays NURS 104');
  const ms=D.buildRound(5,{},10,'medsurg');assert.equal(ms.length,10);
  for(const t of D.LEVELS.medsurg)assert.ok(ms.some(x=>x.type===t),t+' in every Adult Care round');
  assert.ok(ms.every(x=>x.type.startsWith('ms-')),'Adult Care round stays Adult Care');
  assert.deepEqual(D.buildRound(5,{}),r);
  assert.notDeepEqual(D.buildRound(6,{}),r);
  const stats=Object.fromEntries(D.TYPES.map(t=>[t,{seen:10,right:10}]));
  stats.drip={seen:10,right:2};stats.weight={seen:10,right:4};
  const w=D.buildRound(9,stats).map(x=>x.type);
  assert.equal(w.filter(t=>t==='drip').length,2);assert.equal(w.filter(t=>t==='weight').length,2);
  assert.equal(new Set(D.buildRound(9,stats).map(x=>x.seed)).size,10);
  for(const x of D.buildRound(9,stats))assert.ok(D.make(x.type,x.seed).answer>0);
  assert.equal(D.buildRound(3,undefined).length,10);
  assert.equal(D.buildRound(3,{drip:{seen:0,right:0},junk:{seen:5,right:0}}).length,10);
});

test('walkthrough uses dimensional analysis and its chain multiplies out to the answer',()=>{
  for(const type of D.TYPES)for(let seed=1;seed<=500;seed++){
    const p=D.make(type,seed),all=p.steps.map(s=>s.label+' '+s.text).join(' ');
    assert.ok(!/Desired|Have \(on hand\)/.test(all),type+' has no desired-over-have wording');
    if(type==='intake')continue;
    assert.match(p.steps[0].text,/^Put it on the left: X /,type);
    const chained=p.steps.filter(s=>s.frac);
    assert.ok(chained.length>=1,type+' shows a fraction chain');
    const full=chained.at(-1);
    assert.ok(full.lead.startsWith('X ')&&full.lead.endsWith('='));
    for(const f of full.frac)assert.ok(f.top&&f.bottom&&typeof f.top==='string');
    const top=p.chain.reduce((a,r)=>a*r.t[0],1),bottom=p.chain.reduce((a,r)=>a*r.b[0],1);
    assert.ok(Math.abs(top/bottom-p.raw)<1e-9,type+' '+seed+' chain '+top+'/'+bottom+' vs '+p.raw);
    assert.equal(full.frac.length,p.chain.length);
    // December 17 (Eric's tutor and course): start with what is ordered, end with what is available.
    // Dose and drip problems end on the factor that carries the wanted unit (label or drop factor).
    if(/^(solid|liquid|injectable|weight|drip|insulin|ms-dose|ms-titrate)$/.test(type))
     assert.ok(p.unit.startsWith(p.chain.at(-1).t[1]),type+' '+seed+' ends with what is available');
    if(/^(solid|liquid|injectable)$/.test(type))
     assert.ok(p.chain[0].b[0]===1&&p.chain[0].b[1]==='',type+' '+seed+' starts with what is ordered');
  }
  const h=(()=>{for(let s=1;s<5000;s++){const p=D.make('injectable',s);if(/8,000 units/.test(p.stem))return p}})();
  assert.equal(h.steps.find(s=>s.frac&&s.frac.length===2).text,'X mL = 8,000 units / 1 × 1 mL / 10,000 units');
  assert.equal(h.steps[1].label,'Start with what is ordered');
  const d=(()=>{for(let s=1;s<5000;s++){const p=D.make('drip',s);if(/1,500 mL/.test(p.stem)&&/10 hr/.test(p.stem)&&/15 gtt/.test(p.stem))return p}})();
  assert.equal(d.steps.filter(s=>s.frac).at(-1).text,'X gtt/min = 1,500 mL / 10 hr × 1 hr / 60 min × 15 gtt / 1 mL');
});
