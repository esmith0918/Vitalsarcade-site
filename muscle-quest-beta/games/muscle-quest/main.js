// Muscle Quest: wires the shared engine (viewer, data, quiz rules) to this game's UI.
// All teaching text comes from data/structures.json. Nothing educational is hardcoded here.
import { AnatomyViewer } from '../../engine/viewer.js';
import { loadAnatomy } from '../../engine/anatomy-data.js';
import { FindQuiz, MAX_ATTEMPTS } from '../../engine/quiz.js';
import { BlitzRound, SCORING, readBoard, boardRank, saveToBoard, readUnlocked, unlockUpTo, cleanInitials } from '../../engine/blitz.js';

const BODY_MANIFEST = 'assets/models/body.manifest.json';
const QUESTIONS_PER_ROUND = 6;
const BEST_KEY = 'vitalsarcade.musclequest.best.shoulder_arm_right';   // same key as Milestone 1, so saved bests survive
const SKELETON = 'skeleton';
const DRILL_QUESTIONS = 10;
let quizKind = 'notes', drillRegion = null;      // Find It: 'notes' (muscles with study notes) or 'drill' (names, by region)

const $ = (s, r = document) => r.querySelector(s);
const panel = $('#panel');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const viewer = new AnatomyViewer($('#viewport'));
// On narrow screens the view and region controls span the top of the model area: fit the model below them.
function syncPadding() {
  const vp = $('#viewport').getBoundingClientRect(), tl = $('.topleft').getBoundingClientRect();
  viewer.setPadding(tl.width > vp.width * 0.5 ? tl.bottom - vp.top + 6 : 0);
}
new ResizeObserver(syncPadding).observe($('.topleft')); new ResizeObserver(syncPadding).observe($('#viewport'));
let anatomy, mode = 'explore', selectedId = null, isolated = false, quiz = null;
let blitzLevels = null, blitz = null, blitzLevel = null, blitzRaf = 0, blitzAdvance = 0, blitzLocked = false;
const GAME = 'musclequest';
let region = 'full';                 // 'full' | a region id from the manifest | 'quiz' (zoomed to the current game's muscles)
let coreReady = false;               // true once every non-optional pack is on screen
const packState = new Map();         // pack id -> 'idle' | 'loading' | 'ready' | 'error'
const wrapped = () => document.querySelector('meta[name="mq-model-format"]')?.content === 'b64json';

const FACTS = [['location_hint', 'Location'], ['function', 'Action'], ['origin', 'Origin'], ['insertion', 'Insertion'],
  ['innervation', 'Innervation'], ['blood_supply', 'Blood supply'], ['clinical_relevance', 'Clinical relevance'], ['common_injuries', 'Common injuries']];

function setViewButtons(name) {
  if (name === 'lateral') name = 'right';
  document.querySelectorAll('.views button').forEach((b) => b.setAttribute('aria-pressed', String(name != null && b.dataset.view === name)));
}

/* ---------- Regions, layers, loading ---------- */
const regions = () => anatomy.manifest.regions;
function regionTitle(id) { return id === 'full' ? 'Full Body' : id === 'quiz' ? 'Game area' : regions()[id]?.title || id; }

function setRegion(id, view = null) {
  region = id;
  if (id === 'full') viewer.clearFocus(view || 'anterior');
  else { const r = regions()[id]; viewer.focusBox(r.box_m, view || r.default_view); }
  setViewButtons(viewer.view);
  renderRegionMenu();
}
/** Zoom to the box that holds a set of structures (used by the games). */
function focusStructures(ids, view = 'anterior') {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const id of ids) { const b = anatomy.get(id)?.bounds_m; if (!b) continue;
    for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], b.min[i]); hi[i] = Math.max(hi[i], b.max[i]); } }
  if (!isFinite(lo[0])) return;
  region = 'quiz'; viewer.focusBox({ min: lo, max: hi }, view); setViewButtons(viewer.view); renderRegionMenu();
}
function renderRegionMenu() {
  $('#region-label').textContent = regionTitle(region);
  const items = [['full', 'Full Body', ''], ...Object.entries(regions()).map(([id, r]) =>
    [id, r.title, `${r.structure_count} structures${r.framed_side === 'right' ? ' · zooms to the right side' : ''}`])];
  $('#region-menu').innerHTML = items.map(([id, title, sub]) =>
    `<button data-region="${esc(id)}" aria-pressed="${region === id}">${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ''}</button>`).join('');
}
function renderLayerMenu() {
  const files = anatomy.manifest.files, mb = (b) => `${(b / 1e6).toFixed(1)} MB`;
  const sk = files.find((f) => f.id === SKELETON);
  const rows = [`<button data-layer="${SKELETON}" aria-pressed="${viewer.isPackVisible(SKELETON)}">Skeleton<small>${sk.structures} bone, tooth and cartilage structures</small></button>`,
    `<button data-layer="muscles" aria-pressed="${musclesVisible}">Muscles<small>All loaded muscle regions</small></button>`];
  for (const f of files.filter((x) => x.optional)) {
    const st = packState.get(f.id) || 'idle';
    const sub = st === 'loading' ? 'Loading…' : st === 'error' ? 'Could not load. Tap to retry.' : st === 'ready' ? `${f.structures} structures` : `Not loaded. Tap to load (${mb(f.bytes)})`;
    rows.push(`<button data-layer="${esc(f.id)}" aria-pressed="${st === 'ready' && viewer.isPackVisible(f.id)}" ${st === 'loading' ? 'disabled' : ''}>${esc(f.title.split(' (')[0])}<small>${esc(sub)}</small></button>`);
  }
  $('#layer-menu').innerHTML = rows.join('');
}
let musclesVisible = true;
function closeMenus() {
  for (const k of ['region', 'layer']) { $(`#${k}-menu`).hidden = true; $(`#${k}-toggle`).setAttribute('aria-expanded', 'false'); }
}
function toggleMenu(k) {
  const open = $(`#${k}-menu`).hidden; closeMenus();
  if (open) { $(`#${k}-menu`).hidden = false; $(`#${k}-toggle`).setAttribute('aria-expanded', 'true'); }
}
function progress(text) { const p = $('#progress'); p.hidden = !text; p.textContent = text || ''; }

async function loadPack(f) {
  if (packState.get(f.id) === 'ready' || packState.get(f.id) === 'loading') return;
  packState.set(f.id, 'loading'); renderLayerMenu();
  try {
    const visible = f.id === SKELETON ? true : musclesVisible;
    await viewer.load(`assets/models/${f.model}${wrapped() ? '.b64.json' : ''}`, { pack: f.id, visible });
    packState.set(f.id, 'ready');
  } catch (err) { console.error(err); packState.set(f.id, 'error'); }
  renderLayerMenu();
}
async function ensurePackFor(id) {
  const s = anatomy.get(id); if (!s) return false;
  const f = anatomy.manifest.files.find((x) => x.id === s.pack);
  if (f && packState.get(f.id) !== 'ready') { progress(`Loading ${f.title.split(' (')[0]}…`); await loadPack(f); progress(''); }
  return viewer.meshes.has(id);
}
async function toggleLayer(id) {
  if (id === 'muscles') {
    musclesVisible = !musclesVisible;
    for (const f of anatomy.manifest.files) if (f.id !== SKELETON && packState.get(f.id) === 'ready') viewer.setPackVisible(f.id, musclesVisible);
  } else if (id === SKELETON) viewer.setPackVisible(SKELETON, !viewer.isPackVisible(SKELETON));
  else {
    const f = anatomy.manifest.files.find((x) => x.id === id);
    if (packState.get(id) !== 'ready') { progress(`Loading ${f.title.split(' (')[0]}…`); await loadPack(f); progress(''); viewer.setPackVisible(id, true); }
    else viewer.setPackVisible(id, !viewer.isPackVisible(id));
  }
  renderLayerMenu();
}
function goView(name, focusId = null) { viewer.setView(name, true, focusId); setViewButtons(name); }
function resetView() { if (region === 'full' || region === 'quiz') { region = 'full'; viewer.clearFocus('anterior'); setViewButtons('anterior'); renderRegionMenu(); } else setRegion(region); }

/* ---------- Explore ---------- */
let searchText = '';
const SIDE_LABEL = { right: 'Right side', left: 'Left side', midline: 'Midline' };
function searchResultsHtml() {
  if (searchText.trim().length < 2) return '';
  const hits = anatomy.search(searchText);
  if (!hits.length) return '<p class="muted small" id="search-empty">No muscle with that name is in this model. See the missing list below.</p>';
  return `<ul class="list" id="search-results">${hits.map((t) => `<li><button class="btn" data-select="${esc(t.id)}">${esc(t.common_name)}<small>${esc(regions()[t.nav_region]?.title || '')}</small></button></li>`).join('')}</ul>`;
}
function renderExplore() {
  const s = selectedId && anatomy.get(selectedId);
  if (!s) {
    const c = anatomy.counts(), miss = coverage?.missing || [];
    panel.innerHTML = `
      <h2>Explore</h2>
      <p class="muted">Tap any structure on the model. Drag to rotate. Pinch or scroll to zoom. Use Region to jump to a body area.</p>
      <div class="disclosure" id="beta-disclosure"><p class="small"><span class="chip chip-beta">Beta</span> Muscle Quest is still under development. Anatomy coverage is incomplete, and every study note is an unverified draft that is still being checked. It is not an approved nursing or anatomy study resource.</p>
        <button class="linklike small" data-about="1" type="button">More about this beta</button></div>
      <label class="small muted" for="search">Find a muscle by name</label>
      <input class="search" id="search" type="search" autocomplete="off" spellcheck="false" placeholder="For example: soleus" value="${esc(searchText)}">
      <div id="search-out">${searchResultsHtml()}</div>
      <h3>Muscles with study notes</h3>
      <ul class="list">${anatomy.targets().map((t) => `<li><button class="btn" data-select="${esc(t.id)}">${esc(t.common_name)}</button></li>`).join('')}</ul>
      <p class="muted small">This model holds ${c.muscleTypes} named muscles and muscle groups (${c.muscleStructures} counting left and right separately). Only ${anatomy.targets().length} have study notes so far.</p>
      ${miss.length ? `<details class="more"><summary>Not in this model yet (${miss.length})</summary>
        <p class="muted small">The source dataset (BodyParts3D 4.0) has no mesh for these. Nothing was made up to fill the gaps.</p>
        <ul class="small">${miss.map((m) => `<li>${esc(m)}</li>`).join('')}</ul></details>` : ''}`;
    return;
  }
  const full = s.role === 'target', twin = s.twin && anatomy.get(s.twin);
  const reg = regions()[s.nav_region]?.title;
  panel.innerHTML = `
    <h2>${esc(s.common_name)}</h2>
    <p class="muted small">${s.pronunciation ? esc(s.pronunciation) + ' · ' : ''}${esc(SIDE_LABEL[s.side] || s.side)}${twin ? ' · both sides highlighted' : ''}${reg ? ' · ' + esc(reg) : ''}</p>
    <p>${full ? '<span class="chip chip-warn">Unverified draft</span>' : '<span class="chip chip-muted">Name only</span>'}</p>
    ${full ? `<p>${esc(s.description)}</p>
      <dl class="facts">${FACTS.filter(([k]) => s[k]).map(([k, label]) => `<div><dt>${label}</dt><dd>${esc(s[k])}</dd></div>`).join('')}</dl>`
    : '<p class="muted">Study notes have not been added for this structure yet. The name comes from the source dataset.</p>'}
    <dl class="facts"><div><dt>Source mesh (BodyParts3D)</dt><dd class="small">${esc(s.source_parts.join('; '))}${s.side_source !== 'source_name' ? '<br><span class="muted">Side read from the mesh position, not the source name.</span>' : ''}</dd></div></dl>
    <h3>View</h3>
    <div class="row">
      <button class="btn btn-ghost" id="isolate" aria-pressed="${isolated}">${isolated ? 'Show all' : 'Isolate'}</button>
      <button class="btn btn-ghost" id="deselect">Close</button>
    </div>
    <div class="row" style="margin-top:8px">
      <button class="btn btn-ghost" id="peel" title="Hide whatever covers this structure from where you are looking">Uncover</button>
      <button class="btn btn-ghost" id="unpeel" ${viewer.peeled.size ? '' : 'disabled'}>Restore${viewer.peeled.size ? ` (${viewer.peeled.size})` : ''}</button>
    </div>
    <p class="muted small" id="peel-note">${esc(peelNote)}</p>`;
}

/** Best camera view: the study notes' choice, else the measured best view, else the region default. */
// Camera azimuth (degrees) for each named view, matching viewer.setOrbit: 0 = front, 90 = model's left, 180 = back.
const VIEW_AZIMUTH = { anterior: 0, left: 90, posterior: 180, right: 270, lateral: 270 };
function bestView(id) {
  const s = anatomy.get(id);
  return s?.best_view || coverage?.tappable?.[id] || regions()[s?.nav_region]?.default_view || 'anterior';
}
/** Muscles a name drill may ask in a region: measured tappable, right side or midline, already loaded. */
function drillTargets(regionId) {
  const tap = coverage?.tappable || {};
  return anatomy.inRegion(regionId).filter((s) => s.system === 'muscle' && s.side !== 'left' && tap[s.id] && viewer.meshes.has(s.id));
}

let peelNote = 'Uncover hides whatever covers this structure from the current view. It is a view tool, not a layer label.';
/**
 * Uncover: find the standard view from which the fewest structures cover the selected one, turn there,
 * then hide what covers it (a few passes deep) until it can be tapped. Nothing is moved or relabelled.
 */
function peelSelected() {
  if (!selectedId) return;
  const ids = pair(selectedId).filter((x) => viewer.isVisible(x));
  const coverFrom = (n = 60) => [...new Set(ids.flatMap((x) => viewer.occludersOf(x, n)))].filter((x) => !ids.includes(x));
  const v = viewer, saved = { p: v.camera.position.clone(), t: v.controls.target.clone(), view: v.view };
  let best = null;
  for (const name of ['anterior', 'posterior', 'right', 'left']) {
    v.setView(name, false, selectedId);
    const n = coverFrom(30).length;
    if (!best || n < best.n) best = { name, n };
  }
  v.camera.position.copy(saved.p); v.controls.target.copy(saved.t); v.controls.update(); v.view = saved.view;
  v.setView(best.name, false, selectedId);                  // compute from the chosen view...
  let hidden = 0;
  for (let pass = 0; pass < 4; pass++) {
    const cover = coverFrom();
    if (!cover.length) break;
    v.peel(cover); hidden += cover.length;
    if (v.tapPointOf(selectedId, 40)) break;
  }
  v.camera.position.copy(saved.p); v.controls.target.copy(saved.t); v.controls.update();
  goView(best.name, selectedId);                             // ...then glide there so the player sees the move
  const label = { anterior: 'front', posterior: 'back', right: 'right side', left: 'left side' }[best.name];
  peelNote = hidden ? `Turned to the ${label} and hid ${hidden} structure${hidden === 1 ? '' : 's'} covering it. Restore brings them back.`
    : `Nothing covers it from the ${label}.`;
  renderExplore();
}

const pair = (id) => [id, anatomy.twinOf(id)].filter((x) => x && viewer.meshes.has(x));
function select(id) {
  if (id !== selectedId) peelNote = 'Uncover hides whatever covers this structure from the current view. It is a view tool, not a layer label.';
  viewer.clearStates();
  selectedId = id;
  if (!id) { isolated = false; viewer.isolate(null); }
  else { for (const x of pair(id)) viewer.setState(x, 'selected'); if (isolated) viewer.isolate(pair(id)); }   // bilateral highlight
  renderExplore();
  panel.scrollTop = 0;
}
async function selectAndShow(id) {
  if (!(await ensurePackFor(id))) return;
  const s = anatomy.get(id);
  if (!viewer.isVisible(id)) { if (s.pack === SKELETON) viewer.setPackVisible(SKELETON, true); else if (!musclesVisible) await toggleLayer('muscles'); else viewer.setPackVisible(s.pack, true); renderLayerMenu(); }
  select(id);
  if (s.nav_region && region !== s.nav_region) { region = s.nav_region; viewer.focusBox(regions()[region].box_m, null, false); renderRegionMenu(); }
  goView(bestView(id), id);
}

/* ---------- Find the Muscle ---------- */
function renderQuizIntro() {
  const best = readBest('notes');
  const regs = Object.entries(regions()).map(([id, r]) => [id, r.title, drillTargets(id).length]).filter(([, , n]) => n > 0);
  panel.innerHTML = `
    <h2>Find the Muscle</h2>
    <p>You get a muscle name. Tap that muscle on the model. Left or right side both count.</p>
    <p class="muted small">First try scores 100, second 50, third 25. Wrong taps never score. A hint halves the points.</p>
    <h3>Study notes round</h3>
    <p class="muted small">${QUESTIONS_PER_ROUND} questions on the ${anatomy.targets().length} muscles with study notes. Feedback shows what each muscle does (unverified draft text).${best != null ? ` Your best: <b>${best}</b>.` : ''}</p>
    <button class="btn btn-primary" id="quiz-start" ${coreReady ? '' : 'disabled'}>${coreReady ? 'Start round' : 'Loading model…'}</button>
    <h3>Name drill by region</h3>
    <p class="muted small">Up to ${DRILL_QUESTIONS} muscles from one region, names only. Only muscles measured as tappable from outside are asked. Names come from the source dataset; no study notes yet.</p>
    ${coreReady ? `<ul class="list">${regs.map(([id, title, n]) => { const b = readBest('drill.' + id);
      return `<li><button class="btn" data-drill="${esc(id)}">${esc(title)}<small>${n} muscles${b != null ? ` · best ${b}` : ''}</small></button></li>`; }).join('')}</ul>`
      : '<p class="small muted">Regions open when the model has loaded.</p>'}`;
}

function renderQuestion(feedback = null) {
  const c = quiz.current, t = anatomy.get(c.targetId);
  const fb = feedback || { cls: 'info', title: 'Your turn', body: 'Rotate the model if you need to, then tap the muscle.' };
  panel.innerHTML = `
    <div class="prompt"><div class="label">Find this muscle · ${quiz.index + 1} of ${quiz.total}</div><div class="name">${esc(t.common_name)}</div></div>
    <div class="stats">
      <div class="stat"><b id="q-score">${quiz.score}</b><span>Score</span></div>
      <div class="stat"><b id="q-streak">${quiz.streak}</b><span>Streak</span></div>
      <div class="stat"><b>${c.done ? '-' : MAX_ATTEMPTS - c.attempts}</b><span>Tries left</span></div>
    </div>
    <div class="feedback ${fb.cls}" id="feedback" role="status"><strong>${esc(fb.title)}</strong>${esc(fb.body)}</div>
    <div class="row">
      <button class="btn btn-ghost" id="quiz-hint" ${c.done || c.hintUsed ? 'disabled' : ''}>Hint</button>
      <button class="btn btn-primary" id="quiz-next" ${c.done ? '' : 'disabled'}>${quiz.index + 1 === quiz.total ? 'See results' : 'Next'}</button>
    </div>`;
}

function startQuiz(kind = 'notes', regionId = null) {
  quizKind = kind; drillRegion = regionId;
  const targets = kind === 'drill' ? drillTargets(regionId) : anatomy.targets();
  if (!targets.length) return;
  quiz = new FindQuiz(targets, kind === 'drill' ? Math.min(DRILL_QUESTIONS, targets.length) : QUESTIONS_PER_ROUND);
  viewer.isolate(null); viewer.unpeel();
  if (kind === 'drill') { region = regionId; viewer.focusBox(regions()[regionId].box_m, regions()[regionId].default_view); setViewButtons(viewer.view); renderRegionMenu(); }
  else focusStructures(targets.map((t) => t.id));
  nextQuestion();
}
function nextQuestion() {
  viewer.clearStates();
  if (!quiz.next()) return renderSummary();
  renderQuestion();
}
function answer(id) {
  if (!quiz?.current || !id) return;
  const c = quiz.current, target = anatomy.get(c.targetId), picked = anatomy.get(id);
  // The same muscle on the other side of the body is a right answer too.
  const r = quiz.answer(anatomy.sameStructure(id, c.targetId) ? c.targetId : id);
  if (r.result === 'ignored') return;
  if (r.result === 'correct') {
    viewer.clearStates(); viewer.setState(id, 'correct');
    renderQuestion({ cls: 'ok', title: `✓ Correct  +${r.points}`, body: target.function ? `Unverified draft: ${target.function}` : 'Study notes for this muscle have not been added yet.' });
  } else if (r.result === 'wrong') {
    viewer.setState(id, 'wrong');
    renderQuestion({ cls: 'bad', title: '✗ Not quite', body: `That is the ${picked.common_name.toLowerCase()}. ${r.attemptsLeft} ${r.attemptsLeft === 1 ? 'try' : 'tries'} left.` });
  } else {
    viewer.setState(id, 'wrong'); viewer.setState(c.targetId, 'correct');
    goView(bestView(c.targetId), c.targetId);
    renderQuestion({ cls: 'bad', title: '✗ Out of tries', body: `That was the ${picked.common_name.toLowerCase()}. The ${target.common_name.toLowerCase()} is now outlined. ${target.location_hint ? `Unverified draft hint: ${target.location_hint}` : ''}` });
  }
}
function hint() {
  const c = quiz.current; if (!c || c.done) return;
  quiz.useHint();
  const t = anatomy.get(c.targetId);
  // Turn to the best view and move in on the area, so small muscles become tappable on small screens too.
  goView(bestView(c.targetId), c.targetId);
  renderQuestion({ cls: 'info', title: 'Hint (points halved)', body: t.location_hint ? `Unverified draft hint: ${t.location_hint}` : `Turned and zoomed to where it shows best. It is in ${regions()[t.nav_region]?.title || 'this area'}.` });
}
function renderSummary() {
  const s = quiz.summary(), key = quizKind === 'drill' ? 'drill.' + drillRegion : 'notes';
  const best = readBest(key), isBest = best == null || s.score > best;
  if (isBest) writeBest(key, s.score);
  panel.innerHTML = `
    <h2>Round complete</h2>
    <div class="stats">
      <div class="stat"><b>${s.score}</b><span>Score</span></div>
      <div class="stat"><b>${s.firstTry}/${s.total}</b><span>First try</span></div>
      <div class="stat"><b>${s.bestStreak}</b><span>Best streak</span></div>
    </div>
    ${isBest ? '<p class="small">New personal best.</p>' : `<p class="small muted">Personal best: ${best}</p>`}
    ${s.missed.length ? `<h3>Review these</h3><ul class="list">${s.missed.map((id) => `<li><button class="btn" data-review="${esc(id)}">${esc(anatomy.get(id).common_name)}</button></li>`).join('')}</ul>`
      : '<p>No misses. Every muscle found on the first try.</p>'}
    <div class="row"><button class="btn btn-ghost" id="quiz-menu">All rounds</button>
    <button class="btn btn-primary" ${quizKind === 'drill' ? `data-drill="${esc(drillRegion)}"` : 'id="quiz-start"'}>Play again</button></div>`;
  quiz = null;
}
// 'notes' keeps the Milestone 1 key, so saved bests survive. Drills get one key per region.
const bestKey = (k) => (k === 'notes' ? BEST_KEY : `vitalsarcade.musclequest.best.${k}`);
function readBest(k) { try { const v = localStorage.getItem(bestKey(k)); return v == null ? null : Number(v); } catch { return null; } }
function writeBest(k, v) { try { localStorage.setItem(bestKey(k), String(v)); } catch { /* storage unavailable: fine */ } }


/* ---------- Blitz (timed) ---------- */
const nameOf = (id) => anatomy.get(id)?.common_name || id;

function renderBlitzMenu() {
  const unlocked = readUnlocked(GAME);
  panel.innerHTML = `
    <h2>Muscle Blitz</h2>
    <p class="muted small">Find each muscle before the clock runs out. It moves on by itself.
      Correct: ${SCORING.base} points, plus up to ${SCORING.speedMax} for speed and up to ${SCORING.streakCap} for a streak.
      A wrong tap scores nothing and costs ${SCORING.wrongTapSeconds} seconds.</p>
    <ul class="list">${blitzLevels.levels.map((L) => {
      const locked = L.number > unlocked, top = readBoard(GAME, L.id)[0];
      return `<li><button class="btn level" data-level="${esc(L.id)}" ${locked || !coreReady ? 'disabled' : ''}>
        <span><b>Level ${L.number}: ${esc(L.title)}</b>${locked ? ' 🔒' : ''}<br>
        <span class="muted small">${locked ? `Unlock: ${Math.round(blitzLevels.unlock_accuracy * 100)}% correct on level ${L.number - 1}` : esc(L.blurb)}</span><br>
        <span class="small">${L.targets.length} muscles · ${L.seconds_per_question}s each · ${L.questions} questions${top ? ` · Best ${top.score}` : ''}</span></span>
      </button></li>`; }).join('')}</ul>
    ${coreReady ? '' : '<p class="small" id="blitz-wait">Loading model… levels open when the body is ready.</p>'}
    <p class="muted small">Leaderboards are saved on this device only.</p>`;
}

function startBlitz(levelId) {
  blitzLevel = blitzLevels.levels.find((L) => L.id === levelId);
  blitz = new BlitzRound(blitzLevel);
  viewer.clearStates(); viewer.isolate(null);
  focusStructures(blitzLevel.targets);
  nextBlitz();
  cancelAnimationFrame(blitzRaf);
  const loop = () => { blitzTick(); blitzRaf = requestAnimationFrame(loop); };
  blitzRaf = requestAnimationFrame(loop);
}

function nextBlitz() {
  clearTimeout(blitzAdvance); blitzLocked = false;
  viewer.clearStates();
  if (!blitz.next()) return endBlitz();
  const t = anatomy.get(blitz.current.targetId);
  if (blitzLevel.camera === 'auto_best_view') goView(bestView(t.id));
  else if (blitzLevel.camera === 'random_angle') {
    // M3: a random angle, but within 50 degrees of the side where this muscle can be seen, so the target is never hidden.
    const base = VIEW_AZIMUTH[bestView(t.id)] ?? 0;
    viewer.setOrbit(base - 50 + Math.random() * 100, -10 + Math.random() * 30); setViewButtons(null);
  }
  panel.innerHTML = `
    <div class="prompt"><div class="label">Level ${blitzLevel.number} · ${blitz.index + 1} of ${blitz.total}</div>
      <div class="name">${esc(t.common_name)}</div></div>
    <div class="timer" role="timer" aria-label="Time left"><div class="timer-fill" id="b-fill"></div><span id="b-secs"></span></div>
    <div class="stats">
      <div class="stat"><b id="b-score">${blitz.score}</b><span>Score</span></div>
      <div class="stat"><b id="b-streak">${blitz.streak}</b><span>Streak</span></div>
      <div class="stat"><b>${blitz.correct}/${blitz.index}</b><span>Found</span></div>
    </div>
    <div class="feedback info" id="feedback" role="status"><strong>Go!</strong>Tap the muscle on the model.</div>
    <button class="btn btn-ghost" id="blitz-quit">Quit round</button>`;
  blitzTick();
}

function blitzTick() {
  if (!blitz?.current) return;
  if (!blitz.current.done) {
    const left = blitz.timeLeft(), frac = left / blitz.limitMs;
    const fill = $('#b-fill'), secs = $('#b-secs');
    if (fill) { fill.style.width = `${frac * 100}%`; fill.classList.toggle('low', frac < 0.3); }
    if (secs) secs.textContent = `${(left / 1000).toFixed(1)}s`;
  }
  const r = blitz.tick();
  if (r) blitzResult(r, null);
}

function blitzAnswer(id) {
  if (!blitz?.current || blitzLocked || !id) return;
  const r = blitz.answer(anatomy.sameStructure(id, blitz.current.targetId) ? blitz.current.targetId : id);
  if (r.result !== 'ignored') blitzResult(r, id);
}

function blitzResult(r, id) {
  const c = blitz.current, fb = $('#feedback');
  $('#b-score') && ($('#b-score').textContent = blitz.score);
  $('#b-streak') && ($('#b-streak').textContent = blitz.streak);
  const show = (cls, title, body) => { if (fb) { fb.className = `feedback ${cls}`; fb.innerHTML = `<strong>${esc(title)}</strong>${esc(body)}`; } };
  if (r.result === 'wrong') {
    viewer.setState(id, 'wrong');
    setTimeout(() => { if (blitz?.current === c && !c.done) viewer.setState(id, null); }, 500);
    return show('bad', `✗ That's the ${nameOf(id).toLowerCase()}`, `-${SCORING.wrongTapSeconds}s`);
  }
  blitzLocked = true;
  if (r.result === 'correct') {
    viewer.setState(id, 'correct');
    show('ok', `✓ +${r.points}`, `Base ${SCORING.base} · speed +${r.speed}${r.streakBonus ? ` · streak +${r.streakBonus}` : ''}`);
    blitzAdvance = setTimeout(nextBlitz, 750);
  } else {
    if (id) viewer.setState(id, 'wrong');
    viewer.setState(c.targetId, 'correct');
    const t = anatomy.get(c.targetId);
    goView(bestView(t.id));
    show('bad', '⏱ Time', `The ${t.common_name.toLowerCase()} is outlined.`);
    $('#b-secs') && ($('#b-secs').textContent = '0.0s');
    $('#b-fill') && ($('#b-fill').style.width = '0%');
    blitzAdvance = setTimeout(nextBlitz, 1600);
  }
}

function endBlitz() {
  cancelAnimationFrame(blitzRaf); clearTimeout(blitzAdvance);
  const s = blitz.summary(), L = blitzLevel;
  const passed = s.accuracy >= blitzLevels.unlock_accuracy;
  const nextL = blitzLevels.levels.find((x) => x.number === L.number + 1);
  const wasLocked = nextL && nextL.number > readUnlocked(GAME);
  if (passed && nextL) unlockUpTo(GAME, nextL.number);
  const rank = boardRank(GAME, L.id, s);
  panel.innerHTML = `
    <h2>Level ${L.number} complete</h2>
    <div class="stats">
      <div class="stat"><b>${s.score}</b><span>Score</span></div>
      <div class="stat"><b>${s.correct}/${s.total}</b><span>Found</span></div>
      <div class="stat"><b>${s.avgFindSeconds ?? '-'}${s.avgFindSeconds != null ? 's' : ''}</b><span>Avg find</span></div>
    </div>
    ${nextL ? (passed ? (wasLocked ? `<p class="small"><b>Level ${nextL.number} unlocked.</b></p>` : '')
      : `<p class="small muted">Find ${Math.round(blitzLevels.unlock_accuracy * 100)}% to unlock level ${nextL.number}.</p>`) : ''}
    ${rank >= 0 ? `
      <form id="lb-form" class="lb-form">
        <label for="lb-initials">You made the top 10 (#${rank + 1}). Initials:</label>
        <div class="row"><input id="lb-initials" maxlength="3" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC">
        <button class="btn btn-primary" type="submit">Save</button></div>
      </form>` : ''}
    <div id="lb">${boardHtml(L.id)}</div>
    ${s.missed.length ? `<h3>Practice these</h3><ul class="list">${s.missed.map((id) => `<li><button class="btn" data-review="${esc(id)}">${esc(nameOf(id))}</button></li>`).join('')}</ul>` : ''}
    <div class="row" style="margin-top:12px">
      <button class="btn btn-ghost" id="blitz-menu">Levels</button>
      <button class="btn btn-primary" data-level="${esc(L.id)}">Play again</button>
    </div>`;
  window.__mqLastBlitz = s;
  blitz = null;
  $('#lb-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    saveToBoard(GAME, L.id, { initials: cleanInitials($('#lb-initials').value), score: s.score,
      correct: s.correct, total: s.total, avgFindSeconds: s.avgFindSeconds, date: new Date().toISOString().slice(0, 10) });
    $('#lb-form').remove(); $('#lb').innerHTML = boardHtml(L.id);
  });
}

function boardHtml(levelId) {
  const b = readBoard(GAME, levelId);
  if (!b.length) return '<p class="muted small">No scores yet on this device.</p>';
  return `<h3>Top scores (this device)</h3><ol class="board">${b.map((e) =>
    `<li><span class="ini">${esc(e.initials)}</span><span class="sc">${e.score}</span><span class="muted small">${e.correct}/${e.total} · ${e.avgFindSeconds ?? '-'}s</span></li>`).join('')}</ol>`;
}

function stopBlitz() { cancelAnimationFrame(blitzRaf); clearTimeout(blitzAdvance); blitz = null; blitzLocked = false; }

/* ---------- Mode + events ---------- */
function setMode(m) {
  stopBlitz();
  mode = m; quiz = null; selectedId = null; isolated = false; closeMenus(); viewer.unpeel();
  viewer.clearStates(); viewer.isolate(null);
  document.querySelectorAll('.tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.mode === m)));
  if (m === 'explore') renderExplore(); else if (m === 'find') renderQuizIntro(); else renderBlitzMenu();
}

document.addEventListener('input', (e) => {
  if (e.target.id !== 'search') return;
  searchText = e.target.value; $('#search-out').innerHTML = searchResultsHtml();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenus(); });

viewer.addEventListener('pick', (e) => {
  const id = e.detail.id; closeMenus();
  if (mode === 'explore') select(id === selectedId ? null : id);
  else if (mode === 'find' && quiz) answer(id);
  else if (mode === 'blitz') blitzAnswer(id);
});

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) { if (!e.target.closest('.menu')) closeMenus(); return; }
  if (b.id === 'region-toggle') return toggleMenu('region');
  if (b.id === 'layer-toggle') return toggleMenu('layer');
  if (b.dataset.region) { closeMenus(); return setRegion(b.dataset.region); }
  if (b.dataset.layer) return toggleLayer(b.dataset.layer);
  closeMenus();
  if (b.dataset.about) { const d = $('#beta-dialog'); if (d && !d.open) d.showModal?.(); return; }
  if (b.dataset.mode) return setMode(b.dataset.mode);
  if (b.dataset.view) return goView(b.dataset.view);
  if (b.dataset.level) return startBlitz(b.dataset.level);
  if (b.dataset.drill) return startQuiz('drill', b.dataset.drill);
  if (b.dataset.select) return selectAndShow(b.dataset.select);
  if (b.dataset.review) { const id = b.dataset.review; setMode('explore'); return selectAndShow(id); }
  switch (b.id) {
    case 'zoom-in': return viewer.zoom(0.75);
    case 'zoom-out': return viewer.zoom(1.33);
    case 'zoom-reset': return resetView();
    case 'isolate': isolated = !isolated; viewer.isolate(isolated ? pair(selectedId) : null); return renderExplore();
    case 'deselect': return select(null);
    case 'quiz-start': return startQuiz('notes');
    case 'quiz-menu': return renderQuizIntro();
    case 'peel': {   // let the panel show "working" before the (CPU) ray search starts
      const n = $('#peel-note'); if (n) n.textContent = 'Looking for what covers it…';
      b.disabled = true; return setTimeout(peelSelected, 30);
    }
    case 'unpeel': viewer.unpeel(); peelNote = 'Everything is shown again.'; return renderExplore();
    case 'quiz-hint': return hint();
    case 'quiz-next': return nextQuestion();
    case 'blitz-quit': case 'blitz-menu': stopBlitz(); viewer.clearStates(); return renderBlitzMenu();
  }
});

let coverage = null;
(async function init() {
  const t0 = performance.now();
  try {
    anatomy = await loadAnatomy(BODY_MANIFEST, 'data/structures.json');
    blitzLevels = await (await fetch('data/blitz-levels.json')).json();
    coverage = await fetch('data/coverage.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const files = anatomy.manifest.files;
    // Phones and small screens skip the two heavy optional packs until asked for (Layers menu).
    const lite = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 700
      || new URLSearchParams(location.search).has('lite');
    const perf = { lite, packs: [], firstBodyMs: null, coreMs: null, allMs: null };
    window.__mq = { viewer, anatomy, perf, get quiz() { return quiz; }, get blitz() { return blitz; }, get levels() { return blitzLevels; },
      get region() { return region; }, get coreReady() { return coreReady; }, packState };   // test hook, harmless in production
    renderRegionMenu(); renderLayerMenu();
    setMode('explore');
    const core = files.filter((f) => !f.optional), extra = files.filter((f) => f.optional);
    for (const [i, f] of core.entries()) {
      progress(`Loading ${f.title.split(' (')[0]} · ${i + 1} of ${core.length}`);
      const p0 = performance.now(); await loadPack(f);
      perf.packs.push({ id: f.id, ms: Math.round(performance.now() - p0), state: packState.get(f.id) });
      if (packState.get(f.id) !== 'ready') throw new Error(`Pack failed: ${f.id}`);
      if (i === 0) { $('#loading')?.remove(); perf.firstBodyMs = Math.round(performance.now() - t0); }
    }
    coreReady = true; perf.coreMs = Math.round(performance.now() - t0);
    const orphan = [...viewer.meshes.keys()].filter((id) => !anatomy.get(id));
    if (orphan.length) console.warn('[muscle-quest] meshes without data:', orphan);
    if (mode === 'find' && !quiz) renderQuizIntro(); else if (mode === 'blitz' && !blitz) renderBlitzMenu();
    if (!lite) for (const f of extra) {
      progress(`Loading detail: ${f.title.split(' (')[0]}`);
      const p0 = performance.now(); await loadPack(f);
      perf.packs.push({ id: f.id, ms: Math.round(performance.now() - p0), state: packState.get(f.id) });
    }
    perf.allMs = Math.round(performance.now() - t0);
    progress('');
    window.__mq.loaded = true;
  } catch (err) {
    console.error(err);
    progress('');
    const l = $('#loading') || Object.assign(document.createElement('div'), { className: 'loading', id: 'loading' });
    l.textContent = 'Could not load the anatomy model. Open this page through a web server, not as a file.';
    $('#viewport').appendChild(l);
  }
})();
