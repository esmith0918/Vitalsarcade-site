/* Arcade LIVE: picks this week's featured game and fills the NOVA case card. Needs live-data.js first.
 * The featured game uses the visitor's local week (Monday 00:00 local). No randomness, no network requests.
 * If anything fails, the Acid-Base Arcade card already in the HTML stays as it is.
 */
(function () {
  "use strict";
  var LIVE = window.VA_LIVE;
  if (!LIVE) return;

  /* Calendar day number for a local date. Using Date.UTC on the local year, month and day keeps
     daylight saving changes from shifting the count. Day 0 (1970-01-01) was a Thursday. */
  function dayNum(d) { return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }
  function parseDay(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
    return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) : null;
  }
  function weekdayMon0(n) { return ((n + 3) % 7 + 7) % 7; } /* Monday 0 ... Sunday 6 */
  function fromDayNum(n) { var u = new Date(n * 86400000); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()); }

  function isPlayable(id) { var g = LIVE.GAMES[id]; return !!(g && g.playable && g.url); }

  /* Returns { id, pinned, weekStart } for a local date. */
  function pick(date) {
    var today = dayNum(date || new Date());
    var weekStart = today - weekdayMon0(today);
    for (var i = 0; i < LIVE.PINS.length; i++) {
      var p = LIVE.PINS[i], from = parseDay(p.from);
      if (from !== null && today >= from && today < from + 7 * (p.weeks || 2) && isPlayable(p.game)) {
        return { id: p.game, pinned: true, weekStart: weekStart };
      }
    }
    var list = LIVE.ROTATION.filter(isPlayable);
    var anchor = parseDay(LIVE.ANCHOR);
    if (!list.length || anchor === null) return { id: LIVE.FALLBACK, pinned: false, weekStart: weekStart };
    var weeks = Math.floor((today - anchor) / 7);
    return { id: list[((weeks % list.length) + list.length) % list.length], pinned: false, weekStart: weekStart };
  }
  LIVE.pick = pick; /* exposed for tests */

  function fmt(d, opts) { try { return d.toLocaleDateString("en-US", opts); } catch (e) { return ""; } }
  function $(id) { return document.getElementById(id); }
  function setText(id, text) { var n = $(id); if (n && text != null) n.textContent = text; }
  function shortTitle(g) { return g.shortTitle || g.title; }

  function renderFeatured() {
    var card = $("liveFeat");
    if (!card) return null;
    var choice = pick(new Date());
    var g = LIVE.GAMES[choice.id];
    if (!g || !g.playable) return null;

    var start = fromDayNum(choice.weekStart), end = fromDayNum(choice.weekStart + 6);
    var range = fmt(start, { month: "short", day: "numeric" }) + " to " + fmt(end, { month: "short", day: "numeric" });
    setText("liveFeatWeek", (choice.pinned ? "New release · " : "Featured this week · ") + range);

    if (choice.id !== card.getAttribute("data-game")) {
      card.setAttribute("data-game", choice.id);
      setText("liveFeatKicker", g.kicker);
      setText("liveFeatTitle", g.title);
      setText("liveFeatBlurb", g.blurb);
      setText("liveFeatNote", g.note);
      var st = $("liveFeatStatus");
      if (st) { st.textContent = g.status; st.className = "live-stamp " + g.statusClass; }
      var play = $("liveFeatPlay");
      if (play) { play.href = g.url; setText("liveFeatCta", g.cta); }
      var art = $("liveFeatArt");
      if (art && g.art === "cover") {
        art.className = "live-feat-art is-cover";
        art.innerHTML = '<img class="live-cover" src="' + g.cover + '" alt="" width="1120" height="630" decoding="async" fetchpriority="high">';
        art.querySelector("img").alt = g.coverAlt || "";
      }
    }
    return { id: choice.id, game: g };
  }

  function renderOthers(featuredId) {
    var list = $("liveMore");
    if (!list) return;
    var ids = LIVE.ROTATION.filter(function (id) { return id !== featuredId && isPlayable(id); });
    if (!ids.length) return;
    var html = "";
    ids.forEach(function (id) {
      var g = LIVE.GAMES[id];
      var isBeta = /beta/i.test(g.status);
      html += '<li><a class="live-more-row" href="' + g.url + '"><span class="live-more-name">' + shortTitle(g) +
        '</span><span class="live-stamp ' + g.statusClass + '">' + (isBeta ? "Beta" : "Play now") + '</span></a></li>';
    });
    list.innerHTML = html;
  }

  function renderStrip(feat) {
    setText("liveDate", fmt(new Date(), { weekday: "long", month: "long", day: "numeric" }));
    if (feat) setText("liveStripGame", shortTitle(feat.game));
  }

  /* The game library highlights the same game as this week's featured card. */
  function markLibrary(g) {
    var cards = document.querySelectorAll("#games .game-card");
    Array.prototype.forEach.call(cards, function (card) {
      var a = card.querySelector("a.btn");
      card.classList.toggle("is-featured", !!(g && a && a.getAttribute("href") === g.url));
    });
  }

  function renderNova() {
    var card = $("liveNova"), stripItem = $("liveStripNova");
    var lab = window.NovaLab, data = window.NOVA_CASES;
    var ok = !!(card && lab && lab.available && lab.available());
    if (!ok) { if (card) card.hidden = true; if (stripItem) stripItem.hidden = true; return; }
    var c = null;
    try { c = lab.preview ? null : data.publicCaseFor(new Date()); } catch (e) { c = null; }
    if (c) {
      setText("liveNovaTitle", "Case #" + c.id + ": " + c.title);
      setText("liveNovaSubject", c.subject);
      setText("liveStripCase", "#" + c.id);
    }
    var btn = $("liveNovaOpen");
    if (btn) btn.addEventListener("click", function () { lab.open(btn); });
  }

  var feat = null;
  try { feat = renderFeatured(); renderOthers(feat ? feat.id : LIVE.FALLBACK); renderStrip(feat); } catch (e) { /* keep the HTML fallback */ }

  /* NOVA's scripts load with defer, so they are ready by DOMContentLoaded. */
  function novaLater() {
    try { markLibrary(feat ? feat.game : LIVE.GAMES[LIVE.FALLBACK]); } catch (e) { /* library keeps no highlight */ }
    try { renderNova(); } catch (e) { var n = $("liveNova"); if (n) n.hidden = true; } }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", novaLater);
  else novaLater();
})();
