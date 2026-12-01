/* "Which game next?" vote. No dependencies.
   The section stays hidden until a Tally form ID is set in data-tally-id on #vote.
   Tally's script and form load only after the visitor taps "Cast your vote".
   The device note below is a courtesy only; Tally's "Prevent duplicate submissions"
   setting is the real (but not perfect) duplicate check. */
(function () {
  "use strict";
  var sec = document.getElementById("vote");
  if (!sec) return;
  var formId = (sec.getAttribute("data-tally-id") || "").trim();
  if (!/^[A-Za-z0-9]{4,16}$/.test(formId)) return; /* not configured yet: stay hidden */

  var KEY = "va_vote_done_" + formId;
  var startEl = document.getElementById("voteStart");
  var formEl = document.getElementById("voteForm");
  var doneEl = document.getElementById("voteDone");
  var doneText = document.getElementById("voteDoneText");
  var openBtn = document.getElementById("voteOpen");
  var opened = false;

  function hasVoted() { try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; } }
  function markVoted() { try { localStorage.setItem(KEY, "1"); } catch (e) {} }

  function showDone(returning) {
    startEl.hidden = true;
    formEl.hidden = true;
    formEl.innerHTML = "";
    if (returning) doneText.textContent = "Looks like you already voted on this device. Thanks for helping us choose!";
    doneEl.hidden = false;
  }

  function embedUrl() {
    return "https://tally.so/embed/" + formId + "?alignLeft=1&hideTitle=1&dynamicHeight=1";
  }

  function openForm() {
    if (opened) return;
    opened = true;
    startEl.hidden = true;
    formEl.hidden = false;
    var loading = document.createElement("p");
    loading.className = "vote-loading";
    loading.textContent = "Loading the vote form...";
    formEl.appendChild(loading);

    var frame = document.createElement("iframe");
    frame.setAttribute("data-tally-src", embedUrl());
    frame.setAttribute("title", "Vote for the next Vitals Arcade game");
    frame.setAttribute("width", "100%");
    frame.setAttribute("height", "520");
    frame.setAttribute("loading", "eager");
    frame.addEventListener("load", function () { if (loading.parentNode) loading.remove(); });
    formEl.appendChild(frame);

    function fallback() { if (!frame.src) frame.src = embedUrl(); } /* fixed height if Tally's script can't load */
    var s = document.createElement("script");
    s.src = "https://tally.so/widgets/embed.js";
    s.async = true;
    s.onload = function () {
      try { window.Tally.loadEmbeds(); } catch (e) { fallback(); }
      setTimeout(fallback, 3000);
    };
    s.onerror = fallback;
    document.head.appendChild(s);
  }

  window.addEventListener("message", function (e) {
    if (e.origin !== "https://tally.so" || typeof e.data !== "string") return;
    if (e.data.indexOf("Tally.FormSubmitted") === -1) return;
    var msg;
    try { msg = JSON.parse(e.data); } catch (err) { return; }
    if (!msg || !msg.payload || msg.payload.formId !== formId) return;
    markVoted();
    showDone(false);
  });

  sec.hidden = false;
  if (hasVoted()) showDone(true);
  else openBtn.addEventListener("click", openForm);
})();
