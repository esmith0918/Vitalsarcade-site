/* Public share links only: omit cache, preview and saved-study parameters. */
(function(root,factory) {
  "use strict";
  var api=factory();
  if(typeof module==="object" && module.exports) module.exports=api;
  else root.VAShareLinks=api;
})(typeof window==="undefined"?this:window,function() {
  "use strict";
  var HOME="https://vitalsarcade.com/";
  function publicUrl(path) {
    try {
      var url=new URL(typeof path==="string"?path:"",HOME);
      if(url.origin!==new URL(HOME).origin || url.username || url.password) return HOME;
      url.search="";
      if(url.hash!=="#play" && url.hash!=="#games") url.hash="";
      return url.href;
    } catch(e) { return HOME; }
  }
  function cleanTitle(value) { return typeof value==="string"?value.replace(/[\r\n\t]+/g," ").trim().slice(0,120):""; }
  function create(game) {
    var name=game && cleanTitle(game.title);
    var title=name?name+" | Vitals Arcade":"Vitals Arcade";
    var text=name?(game.type==="resource"?"Explore ":"Play ")+name+" on Vitals Arcade. Medical science becomes playable.":
      "Explore free nursing and medical science games on Vitals Arcade. Medical science becomes playable.";
    var url=publicUrl(game && game.url);
    return { name:name||"Vitals Arcade",title:title,text:text,url:url,
      facebook:"https://www.facebook.com/sharer/sharer.php?u="+encodeURIComponent(url),
      twitter:"https://x.com/intent/tweet?text="+encodeURIComponent(text)+"&url="+encodeURIComponent(url),
      whatsapp:"https://wa.me/?text="+encodeURIComponent(text+"\n\n"+url),
      email:"mailto:?subject="+encodeURIComponent(title)+"&body="+encodeURIComponent(text+"\r\n\r\n"+url) };
  }
  return { HOME:HOME,publicUrl:publicUrl,create:create };
});
