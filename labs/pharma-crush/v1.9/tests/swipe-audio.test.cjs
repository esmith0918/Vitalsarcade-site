const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const js=html.match(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/)[1];
new Function(js);
const swipe=js.slice(js.indexOf('function swipeNeighbor('),js.indexOf('function applyDragPreview('));
const {swipeNeighbor}=new Function(swipe+'\nreturn {swipeNeighbor};')();
let checked=0;
const check=(message,ok)=>{assert.ok(ok,message);checked++;console.log('PASS',message)};
check('Swipe under 18px is a tap',swipeNeighbor(5,17,0,4,8)===-1);
check('Swipe four directions from center',[swipeNeighbor(9,-30,0,4,8),swipeNeighbor(9,30,0,4,8),swipeNeighbor(9,0,-30,4,8),swipeNeighbor(9,0,30,4,8)].join()==='8,10,5,13');
check('Reject all outward edge swipes',[swipeNeighbor(0,-90,0,4,8),swipeNeighbor(3,95,0,4,8),swipeNeighbor(2,0,-90,4,8),swipeNeighbor(30,0,95,4,8)].every(x=>x===-1));
check('Dominant direction for diagonal swipes',swipeNeighbor(13,23,-40,4,8)===9&&swipeNeighbor(13,-40,23,4,8)===12);
check('All valid grid directions never wrap',Array.from({length:32},(_,i)=>i).every(i=>[[-40,0],[40,0],[0,-40],[0,40]].every(([x,y])=>{const n=swipeNeighbor(i,x,y,4,8);return n===-1||Math.abs(i%4-n%4)+Math.abs(Math.floor(i/4)-Math.floor(n/4))===1;})));
const hapticBody=js.slice(js.indexOf("function haptic(kind='match')"),js.indexOf("$('haptics').checked="));
const state={haptics:false},document={hidden:false},calls=[],navigator={vibrate:x=>calls.push(x)};
const {haptic}=new Function('state','document','navigator',hapticBody+'\nreturn {haptic};')(state,document,navigator);
haptic();check('Haptics disabled by default',calls.length===0);
state.haptics=true;haptic();haptic('power');haptic('win');
check('Opt-in produces match/power/win patterns',calls.length===3&&calls[0]===8&&Array.isArray(calls[1])&&Array.isArray(calls[2]));
document.hidden=true;haptic();check('No vibration when page hidden',calls.length===3);
check('No vibration on unsupported devices',(()=>{navigator.vibrate=undefined;haptic();return calls.length===3})());
const code=js.slice(js.indexOf('let audioBus, noiseBuffer;'),js.indexOf("function syncSound()"));
let created=0,starts=0,stops=0;
const parameter=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}});
const node=()=>({connect(){},gain:parameter(),frequency:parameter(),Q:parameter(),threshold:parameter(),ratio:parameter(),attack:parameter(),release:parameter(),start(){starts++},stop(){stops++}});
class AudioContext {
 constructor(){created++;this.sampleRate=44100;this.currentTime=0;this.state='running';this.destination={};}
 createDynamicsCompressor(){return node()}createGain(){return node()}createOscillator(){return node()}createBiquadFilter(){return node()}createBufferSource(){return node()}createBuffer(a,b){return {getChannelData:()=>new Float32Array(b)};}
}
const audioState={sound:false};const {sound}=new Function('window','state','audio',code+'\nreturn {sound};')({AudioContext},audioState,undefined);
sound();check('Muted audio does not create sound context',created===0);
audioState.sound=true;sound(1);sound(2,'power');sound(3,'win');sound(1,'invalid');
check('Layered sounds share one audio mixer and terminate voices',created===1&&starts>12&&starts===stops);
audioState.sound=false;const prev=starts;sound(2);check('Muted sound has zero new voices',starts===prev);
console.log(checked+' checks passed.');
