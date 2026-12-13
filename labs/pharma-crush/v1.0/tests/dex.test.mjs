import test from 'node:test';
import assert from 'node:assert/strict';
import {pharmaLibrary as lib,studyPair} from '../pharmacology.mjs';
import {readFileSync} from 'node:fs';
const meds=JSON.parse(readFileSync(new URL('../data.js',import.meta.url),'utf8').split('embeddedData=')[1].trim().slice(0,-1)).medications.filter(m=>lib.families[m.classId]);
test('20 covered medicines with complete study steps',()=>{
assert.equal(meds.length,20);
for(const m of meds)assert.equal(lib.families[m.classId].filter(Boolean).length,4);
});
test('both orders link to the same lesson and unknown pairs remain unknown',()=>{
for(const x of lib.examples){
const [a,b]=x.ids;
assert.equal(studyPair(a,b),x);assert.equal(studyPair(b,a),x);
}
assert.equal(studyPair('amlodipine','atorvastatin'),null);
assert.equal(studyPair('losartan','losartan'),null);
});