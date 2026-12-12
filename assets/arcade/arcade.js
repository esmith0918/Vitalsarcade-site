/* Homepage discovery and a shortcut to the last game opened on this device. */
(function () {
  "use strict";
  var cards = Array.prototype.slice.call(document.querySelectorAll("#gameList .game-card"));
  var upcoming = document.querySelectorAll(".upcoming-card");
  var filters = document.getElementById("gameFilters");
  var status = document.getElementById("gameFilterStatus");
  var buttons = filters ? Array.prototype.slice.call(filters.querySelectorAll("button")) : [];
  var names = { all: "playable", nursing: "nursing", anatomy: "anatomy", pharmacology: "pharmacology", physiology: "physiology" };
  function count(topic) { return cards.filter(function (card) { return topic === "all" || card.dataset.topic === topic; }).length; }
  function filter(topic) {
    if (!Object.prototype.hasOwnProperty.call(names, topic)) return;
    cards.forEach(function (card) { card.hidden = topic !== "all" && card.dataset.topic !== topic; });
    buttons.forEach(function (button) { button.setAttribute("aria-pressed", button.dataset.gameFilter === topic ? "true" : "false"); });
    var total = count(topic);
    if (status) status.textContent = "Showing " + total + " " + names[topic] + " game" + (total === 1 ? "" : "s");
  }
  buttons.forEach(function (button) {
    var number = button.querySelector("span");
    if (number) number.textContent = count(button.dataset.gameFilter);
    button.addEventListener("click", function () {
      var topic = button.dataset.gameFilter;
      filter(topic);
      var url = new URL(location.href);
      if (topic === "all") url.searchParams.delete("subject");
      else url.searchParams.set("subject", topic);
      url.hash = "games";
      if (url.href !== location.href) history.pushState(null, "", url);
    });
  });
  function restoreSubject() {
    var topic = new URL(location.href).searchParams.get("subject");
    filter(Object.prototype.hasOwnProperty.call(names, topic) ? topic : "all");
  }
  if (filters && cards.length) {
    filters.hidden = false;
    restoreSubject();
    window.addEventListener("popstate", restoreSubject);
    window.addEventListener("pageshow", restoreSubject);
  }
  var countLabel = document.getElementById("libraryCount");
  if (countLabel) countLabel.textContent = (cards.length + upcoming.length) + " titles · " + cards.length + " playable now";
  var liveCount = document.getElementById("liveAllCount");
  if (liveCount) liveCount.textContent = cards.length;

  var State = window.ArcadeState, games = window.VA_LIVE && window.VA_LIVE.GAMES;
  if (!State || !games) return;
  var storage;
  try { storage = window.localStorage; } catch (e) {}
  var recent = document.getElementById("recentGame");
  var recentLink = document.getElementById("recentGameLink");
  var recentTitle = document.getElementById("recentGameTitle");
  function renderRecent() {
    if (!recent || !recentLink || !recentTitle) return;
    var id = State.readRecent(storage, games), game = id && games[id];
    recent.hidden = !game;
    if (!game) return;
    recentTitle.textContent = game.shortTitle || game.title;
    recentLink.href = game.url;
    recentLink.dataset.gameId = id;
    recentLink.setAttribute("aria-label", "Continue playing " + (game.shortTitle || game.title));
  }
  function remember(id) { State.remember(storage, id, games); renderRecent(); }
  document.addEventListener("click", function (event) {
    if (event.defaultPrevented || event.button !== 0) return;
    var target = event.target && event.target.closest ? event.target.closest("a[href]") : null;
    if (!target) return;
    var owner = target.closest("[data-game-id]");
    var id = owner && owner.dataset.gameId;
    if (target.id === "liveFeatPlay") {
      var feature = document.getElementById("liveFeat");
      id = feature && feature.getAttribute("data-game");
    }
    if (id) remember(id);
  });
  var start = document.getElementById("startBtn");
  if (start) start.addEventListener("click", function () { remember("acid-base"); });
  var clear = document.getElementById("clearRecent");
  if (clear) clear.addEventListener("click", function () {
    if (State.forget(storage)) {
      renderRecent();
      var heading = document.getElementById("games-title");
      if (heading) heading.focus({ preventScroll: true });
    }
  });
  window.addEventListener("pageshow", renderRecent);
  window.addEventListener("storage", function (event) { if (!event.key || event.key === State.RECENT_KEY) renderRecent(); });
  renderRecent();
})();
