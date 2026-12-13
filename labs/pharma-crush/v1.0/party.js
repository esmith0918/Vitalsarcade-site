// Decorative effects never delay or mutate the puzzle.
function ribbonFor(run,stars){
 if(!stars)return '';
 if(run.stageIndex===11 && run.medals.every(n=>n===3))return 'ALL 36 STARS · ARCADE LEGEND';
 if(run.maxChain>=4)return 'CASCADE ROYALTY · ×'+run.maxChain;
 if(run.rowSweeps)return 'SWEEP SUPERSTAR';
 if(stars===3)return 'THREE-STAR SPARK';
 if(run.maxChain>=2)return 'CHAIN CHAMP · ×'+run.maxChain;
 return 'CONNECTION ACE';
}
function partyShower(host,count){
 if(state.reduced || !host?.animate)return;
 const layer=document.createElement('div');
 layer.className='partyRain';layer.setAttribute('aria-hidden','true');
 host.append(layer);
 const colors=['#ffdf38','#68ffea','#ff5794','#91caff','#fff','#d097ff'];
 const width=host.clientWidth, height=host.clientHeight;
 for(let i=0;i<count;i++){
  const bit=document.createElement('i'),side=i%2?1:-1;
  const x=side*(.12+Math.random()*.43)*width;
  bit.style.backgroundColor=colors[i%6];
  layer.append(bit);
  animateElement(bit,[
   {transform:'translate(0,0) scale(.4)',opacity:0},
   {opacity:1,offset:.08},
   {transform:'translate('+x+'px,-'+(35+Math.random()*55)+'px) rotate(190deg)',offset:.32,opacity:1},
   {transform:'translate('+(x*1.23)+'px,'+(height*.72)+'px) rotate(640deg)',opacity:0}
  ],{duration:1000+Math.random()*550,delay:Math.random()*280,easing:'ease-out',fill:'both'});
 }
 setTimeout(()=>layer.remove(),1900);
}
function winShow(earned){
 const result=$('result'),stars=$('resultStars');
 result.classList.toggle('sparkWin',!!earned);
 if(!earned)return;
 $('resultLabel').textContent='✦ '+ribbonFor(state,earned)+' ✦';
 stars.replaceChildren();
 for(let i=0;i<3;i++){
  const star=document.createElement('span');star.textContent=i<earned?'★':'☆';
  star.setAttribute('aria-hidden','true');stars.append(star);
  if(i<earned)animateElement(star,[{transform:'translateY(-24px) rotate(-38deg) scale(.2)',opacity:0},{transform:'scale(1.36) rotate(8deg)',opacity:1,offset:.62},{transform:'scale(1)'}],{duration:420,delay:100+160*i,fill:'backwards'});
 }
 partyShower(result,earned===3?64:42);
}
function matchShow(chain,count,sweep){
 if(state.reduced)return;
 animateElement($('score'),[{transform:'scale(1)'},{transform:'scale(1.22)',color:'#fff37f'},{transform:'scale(1)'}],{duration:360});
 if(chain<2 && count<4 && !sweep)return;
 animateElement($('playfield'),[{boxShadow:'inset 0 0 0 transparent'},{boxShadow:'inset 0 0 26px #65ffe5,0 0 20px #ffe75b'},{boxShadow:'inset 0 0 0 transparent'}],{duration:540});
 if(chain===3 || sweep)partyShower($('fx'),20);
}