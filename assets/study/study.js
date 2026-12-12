(function(){
  "use strict";
  var Data=window.VAStudyData,Core=window.VAStudyCore;
  if(!Data||!Core)return;
  var $=function(id){return document.getElementById(id);};
  var round=null,deckId=null;
  function focus(el){el.focus({preventScroll:true});el.scrollIntoView({block:"center",behavior:"auto"});}
  function setLocation(id,mode){var url=new URL(window.location.href);url.search="";url.searchParams.set("topic",id);url.searchParams.set("mode",mode);url.hash="session";window.history.replaceState(null,"",url.pathname+url.search+url.hash);}
  function start(id,mode,cards){
    if(!Object.prototype.hasOwnProperty.call(Data.decks,id))return;
    deckId=id;round=Core.create(cards||Data.decks[id].cards,mode);
    $("studyCatalogue").hidden=true;$("session").hidden=false;
    $("sessionTitle").textContent=Data.decks[id].title;
    $("sessionMode").textContent=round.mode==="flashcards"?"Flashcards · Rate your own recall":"Self-paced practice · One answer per challenge";
    $("switchMode").textContent=round.mode==="flashcards"?"Switch to practice":"Switch to flashcards";
    $("studyProgress").setAttribute("aria-label",round.mode==="flashcards"?"Reviewed cards":"Completed challenges");
    setLocation(id,round.mode);render();focus($("sessionTitle"));
  }
  function reveal(isCorrect){
    var card=round.cards[round.index],feedback=$("studyFeedback"),source=Data.sources[card.source];
    feedback.hidden=false;feedback.classList.toggle("is-wrong",isCorrect===false);
    $("feedbackTitle").textContent=round.mode==="flashcards"?"The answer":isCorrect?"That's right.":"A useful one to revisit.";
    $("correctAnswer").textContent=card.choices[card.correct];$("answerWhy").textContent=card.why;
    $("answerSource").textContent=source.name;$("answerSource").href=source.url;
    focus(feedback);
  }
  function choose(index){
    var updated=Core.answer(round,index);if(updated===round)return;round=updated;
    var card=round.cards[round.index],isCorrect=index===card.correct;
    $("answerChoices").querySelectorAll("button").forEach(function(button,i){
      button.disabled=true;button.classList.toggle("is-correct",i===card.correct);button.classList.toggle("is-wrong",i===index&&!isCorrect);
      if(i===card.correct||i===index){var label=document.createElement("span");label.className="choice-result";label.textContent=i===card.correct?"Correct":"Your choice";button.appendChild(label);}
    });
    $("studyProgress").value=Core.summary(round).answered;
    $("nextQuestion").hidden=false;reveal(isCorrect);
  }
  function render(){
    var summary=Core.summary(round);$("studyProgress").max=summary.total;$("studyProgress").value=summary.answered;
    $("questionPanel").hidden=round.complete;$("sessionResults").hidden=!round.complete;
    if(round.complete){renderResults(summary);return;}
    var card=round.cards[round.index],flash=round.mode==="flashcards";
    $("sessionStep").textContent=(flash?"Card ":"Challenge ")+(round.index+1)+" of "+round.cards.length;
    $("questionTopic").textContent=card.topic;$("questionPrompt").textContent=card.prompt;
    $("studyFeedback").hidden=true;$("flashcardRatings").hidden=true;$("nextQuestion").hidden=true;$("revealCard").hidden=!flash;
    $("nextQuestion").textContent=round.index===round.cards.length-1?"See session results":"Next challenge";
    var choices=$("answerChoices");choices.replaceChildren();choices.hidden=flash;
    if(!flash)card.choices.forEach(function(choice,i){
      var button=document.createElement("button");button.type="button";button.className="answer-choice";
      var letter=document.createElement("span");letter.className="answer-letter";letter.setAttribute("aria-hidden","true");letter.textContent=String.fromCharCode(65+i);
      var text=document.createElement("span");text.textContent=choice;button.append(letter,text);button.addEventListener("click",function(){choose(i);});choices.appendChild(button);
    });
  }
  function renderResults(summary){
    var flash=round.mode==="flashcards";$("sessionStep").textContent=summary.total+" "+(flash?(summary.total===1?"card reviewed":"cards reviewed"):(summary.total===1?"challenge completed":"challenges completed"));
    $("resultsTitle").textContent=summary.correct+" of "+summary.total+(flash?" marked ‘Got it’.":" correct.");
    $("resultsDescription").textContent=summary.missed.length?(flash?"You marked "+summary.missed.length+" for another look. Give those ideas one more pass.":"You have "+summary.missed.length+" to revisit. Review the explanation, then try those challenges again."):"You've worked through this round. Try the other study mode or choose a new topic when you're ready.";
    $("reviewMissed").hidden=summary.missed.length===0;$("reviewMissed").textContent=flash?"Review those cards":"Review missed challenges";
    $("restartSet").textContent=flash?"Review the full set":"Practice the full set";
    var topics=[];round.cards.forEach(function(card){if(summary.missed.indexOf(card.id)!==-1&&topics.indexOf(card.topic)===-1)topics.push(card.topic);});
    $("reviewTopics").hidden=!topics.length;$("reviewTopicList").replaceChildren();topics.forEach(function(topic){var li=document.createElement("li");li.textContent=topic;$("reviewTopicList").appendChild(li);});
  }
  document.querySelectorAll("[data-launch]").forEach(function(link){link.addEventListener("click",function(event){if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;event.preventDefault();start(link.dataset.launch,link.dataset.mode);});});
  $("nextQuestion").addEventListener("click",function(){var updated=Core.next(round);if(updated===round)return;round=updated;render();focus(round.complete?$("resultsTitle"):$("questionPrompt"));});
  $("revealCard").addEventListener("click",function(){this.hidden=true;$("flashcardRatings").hidden=false;reveal(null);});
  function rate(value){if($("studyFeedback").hidden)return;round=Core.answer(round,value);round=Core.next(round);render();focus(round.complete?$("resultsTitle"):$("questionPrompt"));}
  $("reviewCard").addEventListener("click",function(){rate(false);});$("knowCard").addEventListener("click",function(){rate(true);});
  $("restartSet").addEventListener("click",function(){start(deckId,round.mode);});
  $("reviewMissed").addEventListener("click",function(){var missed=Core.summary(round).missed;start(deckId,round.mode,Data.decks[deckId].cards.filter(function(card){return missed.indexOf(card.id)!==-1;}));});
  $("switchMode").addEventListener("click",function(){start(deckId,round.mode==="practice"?"flashcards":"practice");});
  var query=new URLSearchParams(window.location.search),initial=query.get("topic");
  if(Object.prototype.hasOwnProperty.call(Data.decks,initial))start(initial,query.get("mode"));
})();
