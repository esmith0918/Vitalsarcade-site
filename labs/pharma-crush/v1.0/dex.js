{
 const dlg=$('dex'), query=$('dexSearch'), list=$('dexList'), card=$('dexCard'), inspect=$('inspectMed');
 const meds=data.medications.filter(m=>Object.hasOwn(pharmaLibrary.families,m.classId)).sort((a,b)=>a.id.localeCompare(b.id));
 const link=(url,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+label+' ↗</a>';
 function diagram(shape){
 let scene=shape==='heart'?'<g class="pulse"><path fill="#ff5784" d="M160 101 Q68 39 119 17 Q142 10 160 31 Q181 9 201 17 Q249 41 160 101"/><path d="M118 54h27l8 -14 11 31 9 -17h29" fill="none" stroke="white" stroke-width="4"/></g>':
 shape==='liver'?'<path fill="#cf4978" d="M22 82Q14 5 104 21L159 32Q146 64 99 65Q22 120 22 82"/><path stroke="#fff" fill="none" stroke-width="3" d="M110 51h72m-10 -8 10 8 -10 8"/>'+Array.from({length:9},(_,i)=>'<circle class="'+(i%3?'product':'')+'" cx="'+(213+i%3*33)+'" cy="'+(27+Math.floor(i/3)*29)+'" r="10" fill="#ffcb36"/>').join(''):
 '<rect width="320" height="110" fill="#850f46"/><g fill="#ff7693" stroke="#ffbdaf" stroke-width="6"><path class="wallA" d="M-5 -25H325V36H-5Z"/><path class="wallB" d="M-5 135H325V74H-5Z"/></g>'+[0,1,2,3,4].map(i=>'<ellipse class="cell" cx="'+(i*76)+'" cy="'+(50+i%2*10)+'" rx="13" ry="7" fill="#ec284f" stroke="#ff9e91" stroke-width="3"/>').join('');
 return '<svg aria-hidden="true" viewBox="0 0 320 110">'+scene+'</svg>';
 }
 function example(x){
 $('dexPairs').open=true;
 $('dexExample').innerHTML='<b>'+x.ids.join(' + ')+'</b><h3>'+x.title+'</h3><p>'+x.why+'</p><b>What would you check?</b><p>'+x.check+'</p>'+link('https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid='+x.source,'Interaction label');
 }
 for(const x of pharmaLibrary.examples){
 const b=document.createElement('button'); b.textContent=x.ids.join(' + ');b.onclick=()=>example(x);$('dexChoices').append(b);
 }
 function show(m){
 query.value='';list.replaceChildren();card.hidden=false;
 const id=m.classId,r=responses[id],f=pharmaLibrary.families[id],x=pharmaLibrary.examples.find(e=>e.ids.includes(m.id));
 $('dexPairs').open=false;$('dexExample').replaceChildren();
 card.style.setProperty('--tone',tones[id][0]);
 card.innerHTML='<button id="allMeds">‹ All medications</button><h2>'+m.genericName+'</h2><b>'+classes.get(id).name+'</b><div id="mini">'+diagram(r.shape)+'<strong id="stepName">Baseline</strong></div><button id="simulate">▶ See it work</button><p id="why" aria-live="polite">'+f[0]+'</p><div class="safety"><b>Safety focus</b><p>'+f[2]+'</p></div>'+link(r.source,'Class example label')+' · '+link('https://dailymed.nlm.nih.gov/dailymed/search.cfm?query='+m.id,'Find '+m.id+' labels')+(x?'<button id="pairShortcut">Explore with '+x.ids.find(a=>a!==m.id)+' →</button>':'');
 $('allMeds').onclick=()=>{browse();query.focus()};
 $('simulate').onclick=()=>{
 const on=$('mini').classList.toggle('active');
 $('stepName').textContent=on?f[3]+' · '+r.title:'Baseline';
 $('why').textContent=f[+on];$('simulate').textContent=on?'↺ Back to baseline':'▶ See it work';
 };
 if(x)$('pairShortcut').onclick=()=>{example(x);$('dexPairs').scrollIntoView({block:'start'})};
 dlg.scrollTop=0;$('simulate').focus({preventScroll:true});
 }
 function browse(){
 card.hidden=true;list.replaceChildren();
 for(const m of meds){
 const c=classes.get(m.classId);
 if(![m.id,c.name,paint[m.classId].short,m.classId].join(' ').toLowerCase().includes(query.value.trim().toLowerCase()))continue;
 const b=document.createElement('button');b.innerHTML=m.genericName+' <span>'+paint[m.classId].short+'</span>';b.style.setProperty('--tone',c.color);b.onclick=()=>show(m);list.append(b);
 }
 if(!list.childElementCount)list.textContent='No match in this collection.';
 }
 query.oninput=browse;
 query.onkeydown=e=>{if(e.key==='Enter')list.querySelector('button')?.click()};
 dlg.onkeydown=e=>e.stopPropagation();
 $('dexClose').onclick=()=>dlg.close();
 $('openDex').onclick=()=>{query.value='';browse();dlg.showModal();dlg.scrollTop=0;query.focus()};
 inspect.onclick=()=>{if(state.playing&&!state.paused&&!state.busy){inspect.setAttribute('aria-pressed',inspect.getAttribute('aria-pressed')!=='true');inspect.textContent=inspect.getAttribute('aria-pressed')==='true'?'Tap a tile · Cancel':'Inspect tile'}else $('openDex').click()};
 window.inspectPharmaTile=i=>{if(inspect.getAttribute('aria-pressed')!=='true')return false;inspect.click();dlg.showModal();show(state.board[i]);return true};
}