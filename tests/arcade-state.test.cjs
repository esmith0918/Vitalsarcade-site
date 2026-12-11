const test = require('node:test');
const assert = require('node:assert/strict');
const State = require('../assets/arcade/arcade-state.js');
const games = {'acid-base':{playable:true}, 'pharma-blocks':{playable:true}, 'future':{playable:false}};
function memory() { const data = new Map(); return {getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}; }
test('first visit has no invented recent game',()=>assert.equal(State.readRecent(memory(),games),null));
test('remembers the last launch and can clear it without deleting other preferences',()=>{
  const s=memory();s.setItem('game-score','99');
  assert.ok(State.remember(s,'acid-base',games));
  assert.ok(State.remember(s,'pharma-blocks',games));
  assert.equal(State.readRecent(s,games),'pharma-blocks');
  assert.ok(State.forget(s));assert.equal(State.readRecent(s,games),null);
  assert.equal(s.getItem('game-score'),'99');
});
test('stored URLs, unknown IDs and prototype keys cannot become continue links',()=>{
  for(const game of ['javascript:alert(1)','https://evil.example','missing','__proto__','constructor','future']) {
    const s=memory();s.setItem(State.RECENT_KEY,JSON.stringify({version:1,game}));
    assert.equal(State.readRecent(s,games),null);
    assert.equal(State.remember(s,game,games),false);
  }
});
test('malformed data and unsupported versions are ignored',()=>{
  for(const value of ['{','null','[]','"acid-base"','{"version":2,"game":"acid-base"}']) {
    const s=memory();s.setItem(State.RECENT_KEY,value);assert.equal(State.readRecent(s,games),null);
  }
});
test('blocked or unavailable storage does not break the page',()=>{
  const blocked={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')},removeItem(){throw Error('blocked')}};
  for(const s of [undefined,blocked]) {
    assert.equal(State.readRecent(s,games),null);assert.equal(State.remember(s,'acid-base',games),false);
    assert.equal(State.forget(s),false);assert.equal(State.caseComplete(s,'005',new Date()),false);
    assert.equal(State.completeCase(s,'005',new Date()),false);
  }
});
test('case completion belongs to the exact case and local calendar date',()=>{
  const s=memory(), friday=new Date(2026,11,11,23,59), saturday=new Date(2026,11,12,0,1);
  assert.ok(State.completeCase(s,'005',friday));
  assert.ok(State.caseComplete(s,'005',friday));
  assert.equal(State.caseComplete(s,'004',friday),false);
  assert.equal(State.caseComplete(s,'005',saturday),false);
  assert.equal(State.dayKey(friday),'2026-12-11');
});
test('invalid dates and case IDs never create completion markers',()=>{
  const s=memory();assert.equal(State.completeCase(s,'005',new Date('bad')),false);
  assert.equal(State.completeCase(s,'',new Date()),false);
  assert.equal(State.caseComplete(s,'005',new Date('bad')),false);
});
