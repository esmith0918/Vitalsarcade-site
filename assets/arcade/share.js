/* Explicit share actions only. No third-party widgets or automatic posts. */
(function() {
  "use strict";
  var Links=window.VAShareLinks;
  if(!Links || document.getElementById("arcadeShareDialog")) return;
  var dialog=document.createElement("dialog");
  if(typeof dialog.showModal!=="function") return;
  var icon='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 10 6-3M9 14l6 3"/></svg>';
  dialog.id="arcadeShareDialog"; dialog.className="share-dialog";
  dialog.setAttribute("aria-labelledby","shareTitle");dialog.setAttribute("aria-describedby","shareDescription");
  dialog.innerHTML='<button type="button" class="share-close" aria-label="Close share options">×</button><div class="share-sheet">'+
    '<p class="share-kicker">Better together</p><h2 id="shareTitle">Share Vitals Arcade</h2><p id="shareDescription">Send a little discovery to your classmates.</p>'+
    '<div class="share-channels" aria-label="Sharing services">'+
    '<a data-share-channel="facebook" target="_blank" rel="noopener noreferrer"><span class="share-symbol symbol-facebook" aria-hidden="true">f</span>Facebook<span class="share-out" aria-hidden="true">↗</span></a>'+
    '<a data-share-channel="twitter" target="_blank" rel="noopener noreferrer"><span class="share-symbol symbol-x" aria-hidden="true">X</span>X / Twitter<span class="share-out" aria-hidden="true">↗</span></a>'+
    '<a data-share-channel="whatsapp" target="_blank" rel="noopener noreferrer"><span class="share-symbol symbol-whatsapp" aria-hidden="true">W</span>WhatsApp<span class="share-out" aria-hidden="true">↗</span></a>'+
    '<a data-share-channel="email"><span class="share-symbol symbol-email" aria-hidden="true">@</span>Email<span class="share-out" aria-hidden="true">↗</span></a></div>'+
    '<div class="share-copy-row"><label class="share-link-label" for="shareLink">Share link</label><input id="shareLink" type="text" readonly spellcheck="false"><button type="button" id="shareCopy">Copy link</button></div>'+
    '<button type="button" class="share-native" id="shareNative" hidden>'+icon+'More ways to share</button><p class="share-status" id="shareStatus" role="status" aria-live="polite" aria-atomic="true"></p></div>';
  document.body.appendChild(dialog);
  var close=dialog.querySelector(".share-close"),title=dialog.querySelector("#shareTitle"),input=dialog.querySelector("#shareLink");
  var copy=dialog.querySelector("#shareCopy"),native=dialog.querySelector("#shareNative"),status=dialog.querySelector("#shareStatus");
  var opener=null,payload=null;
  function open(game,button) {
    payload=Links.create(game);opener=button;
    title.textContent="Share "+payload.name;input.value=payload.url;copy.textContent="Copy link";status.textContent="";
    dialog.querySelectorAll("[data-share-channel]").forEach(function(a){a.href=payload[a.dataset.shareChannel];});
    native.hidden=typeof navigator.share!=="function";native.disabled=false;
    if(!dialog.open)dialog.showModal();
    close.focus({preventScroll:true});
  }
  close.addEventListener("click",function(){dialog.close();});
  dialog.addEventListener("click",function(event){if(event.target===dialog)dialog.close();});
  dialog.addEventListener("close",function(){if(opener && opener.isConnected)opener.focus({preventScroll:true});});
  dialog.addEventListener("keydown",function(event){
    if(event.key!=="Tab")return;
    var targets=Array.prototype.filter.call(dialog.querySelectorAll("a[href],button:not([disabled]),input:not([disabled])"),function(el){return el.getClientRects().length>0;});
    if(!targets.length)return;
    var first=targets[0],last=targets[targets.length-1];
    if(event.shiftKey && document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first.focus();}
  });
  copy.addEventListener("click",async function() {
    if(!payload)return;
    var value=payload.url;
    try {
      if(!navigator.clipboard || typeof navigator.clipboard.writeText!=="function")throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(value);
      if(payload.url===value){copy.textContent="Copied!";status.textContent="Link copied. Paste it wherever you like.";}
    } catch(e) {
      input.focus();input.select();input.setSelectionRange(0,input.value.length);
      status.textContent="Link selected. Press and hold to copy, or use Ctrl/Cmd+C.";
    }
  });
  native.addEventListener("click",async function() {
    if(!payload || typeof navigator.share!=="function")return;
    var current=payload;native.disabled=true;
    try {await navigator.share({title:current.title,text:current.text,url:current.url});}
    catch(e){if(e.name!=="AbortError")status.textContent="Choose a service above or copy the link.";}
    finally{native.disabled=false;}
  });
  var games=window.VA_LIVE && window.VA_LIVE.GAMES;
  document.querySelectorAll("#gameList .game-card[data-game-id]").forEach(function(card){
    var id=card.dataset.gameId,game=games && Object.prototype.hasOwnProperty.call(games,id) && games[id];
    var play=card.querySelector("a.btn");
    if(!game || !game.playable || !play || card.querySelector(".game-share"))return;
    var actions=document.createElement("div");actions.className="game-actions";play.parentNode.insertBefore(actions,play);actions.appendChild(play);
    var button=document.createElement("button");button.type="button";button.className="game-share";
    button.setAttribute("aria-label","Share "+(game.shortTitle||game.title));button.setAttribute("aria-haspopup","dialog");
    button.innerHTML=icon+'<span>Share</span>';button.addEventListener("click",function(){open(game,button);});actions.appendChild(button);
  });
  document.querySelectorAll("[data-share-site]").forEach(function(button){
    button.hidden=false;button.setAttribute("aria-haspopup","dialog");button.addEventListener("click",function(){open(null,button);});
  });
  document.querySelectorAll("[data-share-resource]").forEach(function(button){
    button.hidden=false;button.setAttribute("aria-haspopup","dialog");button.addEventListener("click",function(){open({title:button.dataset.shareName,url:button.dataset.shareUrl,type:"resource"},button);});
  });
  document.querySelectorAll("[data-share-strip]").forEach(function(section){section.hidden=false;});
})();
