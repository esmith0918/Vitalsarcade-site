const test=require('node:test'),assert=require('node:assert/strict');
const Data=require('../assets/study/study-data.js'),Core=require('../assets/study/study-core.js');
const cards=Data.decks.fundamentals.cards;
function finish(round,correct=true){while(!round.complete){const card=round.cards[round.index];round=Core.answer(round,round.mode==='flashcards'?correct:correct?card.correct:(card.correct+1)%card.choices.length);round=Core.next(round);}return round;}
test('24 unique source-linked prompts have valid, distinct answer choices',()=>{
  const all=Object.values(Data.decks).flatMap(d=>d.cards);assert.equal(all.length,24);assert.equal(new Set(all.map(c=>c.id)).size,24);
  for(const deck of Object.values(Data.decks))assert.equal(deck.cards.length,12);
  for(const c of all){assert.ok(c.prompt&&c.why&&c.topic);assert.equal(c.choices.length,3);assert.equal(new Set(c.choices).size,3);assert.ok(Number.isInteger(c.correct)&&c.correct>=0&&c.correct<c.choices.length);assert.equal(new URL(Data.sources[c.source].url).protocol,'https:');}
});
test('shuffling preserves the correct answer and does not mutate source material',()=>{
  const before=JSON.stringify(cards);let n=0;const round=Core.create(cards,'practice',()=>((n++*37)%100)/100);
  assert.notDeepEqual(round.cards.map(c=>c.id),cards.map(c=>c.id));
  for(const c of round.cards){const original=cards.find(o=>o.id===c.id);assert.equal(c.choices[c.correct],original.choices[original.correct]);assert.deepEqual(c.choices.slice().sort(),original.choices.slice().sort());}
  assert.equal(JSON.stringify(cards),before);
});
test('unanswered questions cannot advance and invalid answers are ignored',()=>{
  const round=Core.create(cards,'practice');assert.equal(Core.next(round),round);
  for(const value of [-1,3,NaN,1.5,'0',true,null])assert.equal(Core.answer(round,value),round);
});
test('a question scores only once even if a different answer is submitted',()=>{
  let round=Core.create(cards,'practice');const card=round.cards[0];round=Core.answer(round,(card.correct+1)%3);
  assert.equal(Core.answer(round,card.correct),round);assert.equal(Core.summary(round).correct,0);assert.deepEqual(Core.summary(round).missed,[card.id]);
});
test('a full practice round totals 12 and completed rounds cannot change',()=>{
  const round=finish(Core.create(cards,'practice'));
  assert.deepEqual(Core.summary(round),{correct:12,answered:12,total:12,missed:[]});assert.equal(Core.answer(round,0),round);assert.equal(Core.next(round),round);
});
test('reviewing missed questions includes only those cards and resets the round',()=>{
  let round=Core.create(cards,'practice');const missed=round.cards[0].id;round=Core.answer(round,(round.cards[0].correct+1)%3);round=Core.next(round);round=finish(round);
  const summary=Core.summary(round);assert.equal(summary.correct,11);assert.deepEqual(summary.missed,[missed]);
  const review=Core.create(cards.filter(c=>summary.missed.includes(c.id)),'practice');assert.equal(review.cards.length,1);assert.equal(Core.summary(review).answered,0);assert.equal(Core.summary(finish(review)).correct,1);
});
test('flashcards use self-reported recall with separate reviewed and correct counts',()=>{
  let round=Core.create(Data.decks['med-surg'].cards,'flashcards');assert.equal(Core.answer(round,0),round);round=Core.answer(round,false);round=Core.next(round);round=finish(round);
  assert.equal(Core.summary(round).correct,11);assert.equal(Core.summary(round).answered,12);assert.equal(Core.summary(round).missed.length,1);
});
test('unknown modes default to practice and an empty round finishes safely',()=>{
  assert.equal(Core.create(cards,'anything').mode,'practice');const empty=Core.create([],'flashcards');assert.equal(empty.complete,true);assert.deepEqual(Core.summary(empty),{correct:0,answered:0,total:0,missed:[]});assert.equal(Core.next(empty),empty);
});
