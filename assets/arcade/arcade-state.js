/* Small, device-only arcade preferences. No scores or case answers leave the browser. */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ArcadeState = api;
})(typeof window === "undefined" ? this : window, function () {
  "use strict";
  var RECENT_KEY = "va-arcade-recent-v1";
  var CASE_KEY = "va-nova-completed-v1";
  function read(storage, key) {
    try {
      var value = JSON.parse(storage.getItem(key));
      return value && typeof value === "object" && !Array.isArray(value) ? value : null;
    } catch (e) { return null; }
  }
  function write(storage, key, value) {
    try { storage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }
  function known(id, games) {
    return typeof id === "string" && !!games && Object.prototype.hasOwnProperty.call(games, id) && !!games[id].playable;
  }
  function dayKey(date) {
    if (!date || !Number.isFinite(date.getTime())) return "";
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  }
  function readRecent(storage, games) {
    var value = read(storage, RECENT_KEY);
    return value && value.version === 1 && known(value.game, games) ? value.game : null;
  }
  function remember(storage, id, games) {
    return known(id, games) && write(storage, RECENT_KEY, { version: 1, game: id });
  }
  function forget(storage) {
    try { storage.removeItem(RECENT_KEY); return true; } catch (e) { return false; }
  }
  function caseComplete(storage, id, date) {
    var value = read(storage, CASE_KEY), day = dayKey(date);
    return !!day && !!value && value.version === 1 && value.caseId === id && value.date === day;
  }
  function completeCase(storage, id, date) {
    var day = dayKey(date);
    if (!day || typeof id !== "string" || !id || id.length > 32) return false;
    return write(storage, CASE_KEY, { version: 1, caseId: id, date: day });
  }
  return { RECENT_KEY: RECENT_KEY, CASE_KEY: CASE_KEY, dayKey: dayKey, readRecent: readRecent,
    remember: remember, forget: forget, caseComplete: caseComplete, completeCase: completeCase };
});
