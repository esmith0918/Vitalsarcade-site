/* NOVA Welcome Wave v001 (placeholder art). No dependencies. */
(function () {
  "use strict";
  var GAMES_URL = "index.html#games";
  var IMG_URL = "assets/nova/nova-welcome-v2.webp";
  var KEY = "nova-bubble-dismissed";
  var LAB_KEY = "nova-lab-invite-dismissed-on"; /* local calendar date, so the invitation returns the next day */
  var LAB = !!(window.NovaLab && window.NovaLab.available());
  /* Arcade LIVE: when the homepage already shows today's case card, the bubble just says hello. */
  var INVITE = LAB && !document.getElementById("liveNova");

  function today() {
    var d = new Date();
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function read() {
    if (INVITE) { try { return localStorage.getItem(LAB_KEY) === today(); } catch (e) { return false; } }
    try { return sessionStorage.getItem(KEY) === "1"; } catch (e) { return false; }
  }
  function write() {
    if (INVITE) { try { localStorage.setItem(LAB_KEY, today()); } catch (e) {} return; }
    try { sessionStorage.setItem(KEY, "1"); } catch (e) {}
  }

  function el(tag, cls, attrs) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  function init() {
    var root = el("div", "nova-welcome nova-welcome--wave");

    var menu = el("div", "nova-welcome__menu", { role: "dialog", "aria-label": "NOVA menu", id: "nova-menu" });
    menu.hidden = true;
    var title = el("strong"); title.textContent = "NOVA";
    var link = el("a", "nova-welcome__link", { href: GAMES_URL });
    link.textContent = "Explore Games";
    menu.appendChild(title);
    if (LAB) {
      var menuCase = el("button", "nova-welcome__open", { type: "button" });
      menuCase.textContent = "Open today's case";
      menuCase.addEventListener("click", function () { setMenu(false); window.NovaLab.open(btn); });
      menu.appendChild(menuCase);
    }
    menu.appendChild(link);

    var bubble = el("div", "nova-welcome__bubble");
    if (INVITE) {
      bubble.appendChild(document.createTextNode("New mystery today! Can you crack the case?"));
      var openCase = el("button", "nova-welcome__open", { type: "button" });
      openCase.textContent = "Open case";
      openCase.addEventListener("click", function () { window.NovaLab.open(openCase); });
      bubble.appendChild(openCase);
    } else {
      bubble.appendChild(document.createTextNode("Hey! I'm NOVA. Ready to play?"));
    }
    var close = el("button", "nova-welcome__close", { type: "button", "aria-label": "Dismiss message" });
    close.innerHTML = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#08151c" stroke-width="2" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg>';
    bubble.appendChild(close);
    if (read()) bubble.hidden = true;

    var btn = el("button", "nova-welcome__btn", {
      type: "button", "aria-label": "NOVA, open menu", "aria-expanded": "false", "aria-controls": "nova-menu"
    });
    var img = el("img", "nova-welcome__img", {
      src: IMG_URL, alt: "NOVA, a cartoon student nurse in a white lab coat", width: "240", height: "373", decoding: "async"
    });
    btn.appendChild(img);

    root.appendChild(menu); root.appendChild(bubble); root.appendChild(btn);

    function setMenu(open) {
      menu.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    }
    close.addEventListener("click", function () { bubble.hidden = true; write(); btn.focus(); });
    btn.addEventListener("click", function () { setMenu(menu.hidden); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !menu.hidden) { setMenu(false); btn.focus(); }
    });
    document.addEventListener("click", function (e) { if (!root.contains(e.target)) setMenu(false); });

    document.body.appendChild(root);

    /* Step aside while the web demo is on screen so NOVA never covers game buttons. */
    /* Also step aside over the featured game, game library and contact links. */
    var watch = [document.getElementById("play"), document.getElementById("live"), document.getElementById("games"), document.getElementById("connect")].filter(Boolean);
    if (watch.length && "IntersectionObserver" in window) {
      var inView = {};
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { inView[en.target.id] = en.isIntersecting; });
        var on = Object.keys(inView).some(function (k) { return inView[k]; });
        root.classList.toggle("nova-welcome--away", on);
        if (on) setMenu(false);
      }, { rootMargin: "-72% 0px -8% 0px", threshold: 0 }); /* watches a band near the bottom of the screen, where NOVA sits */
      watch.forEach(function (n) { io.observe(n); });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
