(function(root,factory){var core=factory();if(typeof module==="object"&&module.exports)module.exports=core;else root.VAStudyCore=core;})(typeof window!=="undefined"?window:this,function(){
  "use strict";
  function shuffle(items,random){var result=items.slice();random=random||Math.random;for(var i=result.length-1;i>0;i--){var j=Math.min(i,Math.max(0,Math.floor(random()*(i+1))));var t=result[i];result[i]=result[j];result[j]=t;}return result;}
  function create(cards,mode,random){
    var arranged=shuffle(cards,random).map(function(card){
      var order=shuffle(card.choices.map(function(_,i){return i;}),random);
      return Object.assign({},card,{choices:order.map(function(i){return card.choices[i];}),correct:order.indexOf(card.correct)});
    });
    return {cards:arranged,mode:mode==="flashcards"?"flashcards":"practice",index:0,answers:{},complete:arranged.length===0};
  }
  function answer(round,value){
    var card=round.cards[round.index];
    if(round.complete||!card||Object.prototype.hasOwnProperty.call(round.answers,card.id))return round;
    if(round.mode==="practice"&&(!Number.isInteger(value)||value<0||value>=card.choices.length))return round;
    if(round.mode==="flashcards"&&typeof value!=="boolean")return round;
    var answers=Object.assign({},round.answers);answers[card.id]={value:value,correct:round.mode==="flashcards"?value:value===card.correct};
    return Object.assign({},round,{answers:answers});
  }
  function next(round){
    var card=round.cards[round.index];
    if(round.complete||!card||!Object.prototype.hasOwnProperty.call(round.answers,card.id))return round;
    return Object.assign({},round,round.index+1>=round.cards.length?{complete:true}:{index:round.index+1});
  }
  function summary(round){var correct=0,missed=[];round.cards.forEach(function(card){var a=round.answers[card.id];if(a&&a.correct)correct++;else if(a)missed.push(card.id);});return {correct:correct,answered:Object.keys(round.answers).length,total:round.cards.length,missed:missed};}
  return {shuffle:shuffle,create:create,answer:answer,next:next,summary:summary};
});
