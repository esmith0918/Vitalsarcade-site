/* NOVA's Mystery Lab v001 (placeholder art). No dependencies. Needs nova-cases.js first. Safe to delete.
 * Off by default: opens only for an approved case after LAUNCH_DATE, or in preview mode (?novalab=preview).
 */
(function () {
  "use strict";
  var DATA = window.NOVA_CASES;
  if (!DATA) return;

  var IMG_URL = "assets/nova/nova-welcome-v2.webp";
  var GAMES_URL = "#games";
  var params;
  try { params = new URLSearchParams(window.location.search); } catch (e) { params = null; }
  var PREVIEW = !!params && params.get("novalab") === "preview";
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var completedInSession = null;
  var deviceStorage;
  try { deviceStorage = window.localStorage; } catch (e) {}

  function completedToday() {
    if (PREVIEW || !window.ArcadeState) return false;
    var c = todaysCase(), State = window.ArcadeState, date = new Date();
    if (!c) return false;
    return !!(completedInSession && completedInSession.id === c.id && completedInSession.date === State.dayKey(date)) ||
      State.caseComplete(deviceStorage, c.id, date);
  }
  function markComplete(c) {
    if (PREVIEW || !window.ArcadeState) return;
    var State = window.ArcadeState, date = new Date();
    completedInSession = { id: c.id, date: State.dayKey(date) };
    State.completeCase(deviceStorage, c.id, date);
    document.dispatchEvent(new CustomEvent("nova:complete"));
  }


  function todaysCase() {
    if (PREVIEW) {
      var want = params.get("case");
      for (var i = 0; i < DATA.cases.length; i++) if (DATA.cases[i].id === want) return DATA.cases[i];
      return DATA.pickForDate(DATA.cases, new Date(), new Date()); /* preview counts from today, so day one is Case 001 */
    }
    return DATA.publicCaseFor(new Date());
  }

  /* Shuffle once per case per page load. Retries reuse the same order. */
  var orderCache = {};
  function shuffledChoices(c) {
    if (!orderCache[c.id]) {
      var a = c.choices.slice();
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = a[i]; a[i] = a[j]; a[j] = t;
      }
      orderCache[c.id] = a;
    }
    return orderCache[c.id];
  }
  function isCorrect(c, choiceId) { return choiceId === c.answerId; }

  function el(tag, cls, attrs, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }

  var overlay, panel, body, live, opener, current, solved;

  function build() {
    overlay = el("div", "nova-lab", { hidden: "" });
    panel = el("div", "nova-lab__panel", { role: "dialog", "aria-modal": "true", "aria-labelledby": "nova-lab-title", tabindex: "-1" });
    var close = el("button", "nova-lab__close", { type: "button", "aria-label": "Close Mystery Lab" });
    close.innerHTML = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg>';
    close.addEventListener("click", closeLab);
    body = el("div", "nova-lab__body");
    live = el("p", "nova-lab__sr", { "aria-live": "polite", role: "status" });
    var bar = el("div", "nova-lab__bar"); bar.appendChild(close);
    panel.appendChild(bar); panel.appendChild(body); panel.appendChild(live);
    overlay.appendChild(panel);
    overlay.addEventListener("click", function (e) { if (e.target === overlay) closeLab(); });
    overlay.addEventListener("keydown", onKey);
    document.body.appendChild(overlay);
  }

  function render(c) {
    current = c; solved = false;
    body.innerHTML = "";

    if (PREVIEW) {
      var bar = el("div", "nova-lab__draft");
      bar.appendChild(el("p", null, null, "Draft preview: educational content pending clinical review. Not published."));
      var picks = el("div", "nova-lab__picks", { role: "group", "aria-label": "Preview a case" });
      DATA.cases.forEach(function (x) {
        var b = el("button", "nova-lab__pick", { type: "button", "aria-pressed": x.id === c.id ? "true" : "false" }, x.id);
        b.addEventListener("click", function () { render(x); var t = body.querySelector(".nova-lab__pick[aria-pressed='true']"); if (t) t.focus(); });
        picks.appendChild(b);
      });
      bar.appendChild(picks);
      body.appendChild(bar);
    }

    var head = el("div", "nova-lab__head");
    var nova = el("img", "nova-lab__nova", { src: IMG_URL, alt: "", width: "240", height: "373", decoding: "async" });
    var titles = el("div");
    titles.appendChild(el("p", "nova-lab__kicker", null, "NOVA's Mystery Lab · Case #" + c.id));
    titles.appendChild(el("h2", "nova-lab__title", { id: "nova-lab-title" }, c.title));
    titles.appendChild(el("p", "nova-lab__subject", null, c.subject));
    head.appendChild(nova); head.appendChild(titles);
    body.appendChild(head);

    body.appendChild(el("p", "nova-lab__scenario", null, c.scenario));
    if (c.labs) body.appendChild(el("p", "nova-lab__labs", null, c.labs));
    body.appendChild(el("p", "nova-lab__question", { id: "nova-lab-q" }, c.question));

    var list = el("div", "nova-lab__choices", { role: "group", "aria-labelledby": "nova-lab-q" });
    shuffledChoices(c).forEach(function (ch, i) {
      var b = el("button", "nova-lab__choice", { type: "button", "data-choice": ch.id });
      b.appendChild(el("span", "nova-lab__letter", { "aria-hidden": "true" }, "ABC".charAt(i)));
      b.appendChild(el("span", "nova-lab__text", null, ch.text));
      b.appendChild(el("span", "nova-lab__mark"));
      b.addEventListener("click", function () { choose(ch, b); });
      list.appendChild(b);
    });
    body.appendChild(list);

    var clueBtn = el("button", "nova-lab__cluebtn", { type: "button", "aria-expanded": "false", "aria-controls": "nova-lab-clue" }, "Need a clue?");
    var clue = el("p", "nova-lab__clue", { id: "nova-lab-clue", hidden: "" }, "Clue: " + c.clue);
    clueBtn.addEventListener("click", function () {
      var open = clue.hidden;
      clue.hidden = !open;
      clueBtn.setAttribute("aria-expanded", open ? "true" : "false");
      clueBtn.textContent = open ? "Hide clue" : "Need a clue?";
    });
    body.appendChild(clueBtn); body.appendChild(clue);

    body.appendChild(el("div", "nova-lab__feedback", { id: "nova-lab-feedback" }));
    body.appendChild(el("p", "nova-lab__foot", null, "For study practice only. Not medical advice."));
    live.textContent = "";
  }

  function choose(ch, btn) {
    if (solved || btn.disabled) return;
    var fb = body.querySelector("#nova-lab-feedback");
    fb.innerHTML = "";
    if (isCorrect(current, ch.id)) {
      solved = true;
      markComplete(current);
      btn.classList.add("is-correct");
      btn.querySelector(".nova-lab__mark").textContent = "Correct";
      Array.prototype.forEach.call(body.querySelectorAll(".nova-lab__choice"), function (b) { b.disabled = true; });
      var box = el("div", "nova-lab__result nova-lab__result--correct");
      box.appendChild(el("p", "nova-lab__verdict", null, current.correct));
      box.appendChild(el("p", "nova-lab__explain", null, current.explanation));
      if (current.learnWhy) {
        var whyBtn = el("button", "nova-lab__cluebtn nova-lab__whybtn", { type: "button", "aria-expanded": "false", "aria-controls": "nova-lab-why" }, "Learn why");
        var why = el("p", "nova-lab__explain nova-lab__why", { id: "nova-lab-why", hidden: "" }, current.learnWhy);
        whyBtn.addEventListener("click", function () {
          var open = why.hidden;
          why.hidden = !open;
          whyBtn.setAttribute("aria-expanded", open ? "true" : "false");
          whyBtn.textContent = open ? "Hide details" : "Learn why";
        });
        box.appendChild(whyBtn); box.appendChild(why);
      }
      box.appendChild(el("p", "nova-lab__tomorrow", null, "Come back tomorrow for a new case."));
      var games = el("a", "nova-lab__games", { href: GAMES_URL }, "Explore games");
      games.addEventListener("click", function () { closeLab(true); });
      box.appendChild(games);
      fb.appendChild(box);
      live.textContent = current.correct + " " + current.explanation;
      celebrate();
      reveal(box);
      games.focus({ preventScroll: true });
    } else {
      btn.classList.add("is-wrong");
      btn.disabled = true;
      btn.querySelector(".nova-lab__mark").textContent = "Not quite";
      var wrong = el("div", "nova-lab__result nova-lab__result--wrong");
      wrong.appendChild(el("p", "nova-lab__verdict", null, "Not quite. Take another look."));
      wrong.appendChild(el("p", "nova-lab__explain", null, ch.feedback || ""));
      fb.appendChild(wrong);
      live.textContent = "Not quite. " + (ch.feedback || "");
      reveal(wrong);
      var next = body.querySelector(".nova-lab__choice:not([disabled])");
      if (next) next.focus({ preventScroll: true });
    }
  }

  function reveal(node) {
    if (node.scrollIntoView) node.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
  }

  function celebrate() {
    if (reduceMotion) return;
    var img = body.querySelector(".nova-lab__nova");
    if (!img) return;
    img.classList.remove("is-hop"); void img.offsetWidth; img.classList.add("is-hop");
  }

  function focusables() {
    return Array.prototype.filter.call(panel.querySelectorAll("button, a[href]"), function (n) { return !n.disabled && n.offsetParent !== null; });
  }
  function onKey(e) {
    if (e.key === "Escape") { e.stopPropagation(); closeLab(); return; }
    if (e.key !== "Tab") return;
    var f = focusables(); if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function openLab(from) {
    var c = todaysCase();
    if (!c) return false;
    if (!overlay) build();
    opener = from || document.activeElement;
    /* Reopening keeps the case as it was left. In public mode a new day loads the new case. */
    if (!current || (!PREVIEW && current.id !== c.id)) render(c);
    overlay.hidden = false;
    document.documentElement.classList.add("nova-lab-open");
    panel.scrollTop = 0;
    panel.focus();
    return true;
  }
  function closeLab(skipFocus) {
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    document.documentElement.classList.remove("nova-lab-open");
    if (skipFocus !== true && opener && opener.focus && document.contains(opener)) opener.focus();
  }

  window.NovaLab = {
    preview: PREVIEW,
    available: function () { return !!todaysCase(); },
    completedToday: completedToday,
    open: openLab,
    close: closeLab,
    /* exposed for tests */
    _isCorrect: isCorrect,
    _shuffledChoices: shuffledChoices
  };
})();
