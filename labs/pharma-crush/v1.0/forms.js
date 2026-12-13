{
 const products=[
 ['Tartrate','Tablet','IR','6399f2c3-7799-4f8b-b8b7-8d2137b1f852','This conventional tablet is a solid unit. Its film coating does not make it extended release.'],
 ['Succinate','Tablet','ER','7dfe56fe-68b6-4897-9238-0f530c92e27e','This solid tablet contains many controlled-release pellets. A tablet can release medicine gradually too.'],
 ['Succinate','Capsule','ER','9cfa55b4-15c6-40f7-b6e5-41096ee51bfc','In Kapspargo Sprinkle, a shell holds controlled-release pellets. The pellets control release. The shell alone does not tell you the timing.']
 ];
 const panel=document.createElement('section');
 panel.id='formPanel';panel.hidden=true;
 $('dex').append(panel);
 const home=$('dex').querySelector('section');
 function lab(open){
 home.hidden=open;panel.hidden=!open;$('dex').scrollTop=0;
 if(open)$('backDex').focus();else $('formLaunch').focus();
 }
 $('formLaunch').onclick=()=>lab(true);
 $('dex').addEventListener('close',()=>{home.hidden=false;panel.hidden=true});
 panel.innerHTML='<button id="backDex">‹ Pharma Dex</button><h2>One drug, three designs</h2><p>Metoprolol · Compare the labels</p><div id="types"></div><div id="model"><strong id="productTitle"></strong><div id="shell"><i></i><i></i><div id="beads"></div></div><button id="peek" aria-pressed="false">Look inside</button></div><p id="formText" aria-live="polite"></p><label for="clockForm">Drag through release time</label><input id="clockForm" type="range" min="0" max="100" value="35"><div class="track">IR · Immediate release<div><i></i></div></div><div class="track">ER · Extended release<div><i></i></div></div><p id="timing"></p><small>Bars illustrate the amount released so far. No real units, blood levels, onset or dosing intervals are shown.</small><div class="safety"><b>Read the exact label</b><p>Game tiles are symbols. Shape and color cannot identify a medicine or its release type. Never assume products are interchangeable or safe to crush, split, chew or open. Check the specific label and ask a pharmacist.</p><a id="formSource" target="_blank" rel="noopener noreferrer">View product label ↗</a></div>';
 const bars=panel.querySelectorAll('.track');
 function time(){
 const t=Number($('clockForm').value)/100;
 bars[0].querySelector('i').style.width=Math.min(100,350*t)+'%';
 bars[1].querySelector('i').style.width=t*100+'%';
 }
 $('clockForm').oninput=time;time();
 function peek(on){
 $('model').classList.toggle('cutaway',on);
 $('peek').setAttribute('aria-pressed',String(on));$('peek').textContent=on?'Outside view':'Look inside';
 }
 $('peek').onclick=()=>peek(!$('model').classList.contains('cutaway'));
 function choose(i){
 const [salt,form,speed,source,detail]=products[i];
 Array.from($('types').children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 $('productTitle').textContent='Metoprolol '+salt.toLowerCase()+' · '+form+' '+speed;
 $('model').className=form;
 $('beads').replaceChildren();
 if(i)for(let n=0;n<24;n++)$('beads').append(document.createElement('span'));
 $('formText').textContent=detail;
 $('timing').textContent=i?'ER spreads release over a longer period. Compare both ER designs at the same slider position.':'IR releases medicine relatively quickly. This does not mean the effect is instant.';
 $('formSource').href='https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid='+source;
 bars.forEach((b,j)=>b.classList.toggle('chosen',j===Number(i>0)));
 peek(false);
 }
 products.forEach((p,i)=>{const b=document.createElement('button');b.textContent=p[1]+' '+p[2];b.onclick=()=>choose(i);$('types').append(b)});
 choose(0);
}
$('heroDex').onclick=()=>$('openDex').click();
