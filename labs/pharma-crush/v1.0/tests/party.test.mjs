import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../party.js',import.meta.url),'utf8');
function setup(reduced){
 const el=()=>({children:[],style:{},animate(){},setAttribute(){},classList:{toggle(){}},replaceChildren(){this.children=[]},append(n){this.children.push(n)},remove(){this.removed=true}});
 const result=el(),resultStars=el(),resultLabel=el(),nodes={result,resultStars,resultLabel};
 const animations=[],cleanup=[];
 const ctx={state:{reduced,stageIndex:0,maxChain:1},$:id=>nodes[id],document:{createElement:el},animateElement:n=>{if(!reduced)animations.push(n)},setTimeout:f=>cleanup.push(f)};
 vm.runInNewContext(source,ctx);
 return {...ctx,...nodes,animations,cleanup};
}
test('no celebration on loss',()=>{const c=setup(false);c.winShow(0);assert.equal(c.animations.length,0);assert.equal(c.result.children.length,0)});
test('reduced motion retains earned stars and title without confetti',()=>{const c=setup(true);c.winShow(2);assert.equal(c.resultStars.children.map(n=>n.textContent).join(''),'★★☆');assert.equal(c.result.children.length,0);assert.match(c.resultLabel.textContent,/ACE/)});
test('three star finale launches and cleans up confetti',()=>{const c=setup(false);c.winShow(3);assert.equal(c.animations.length,67);c.cleanup[0]();assert.ok(c.result.children[0].removed)});
test('final badge requires all stars',()=>{const c=setup(false);const run={stageIndex:11,medals:Array(12).fill(3)};assert.match(c.ribbonFor(run,3),/LEGEND/);run.medals[0]=2;assert.doesNotMatch(c.ribbonFor(run,3),/LEGEND/)});
