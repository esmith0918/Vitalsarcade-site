// Built with core.mjs + campaign.mjs + the unchanged v0.4.2 medication database.
const $ = id => document.getElementById(id);
const read = key => { try { const n = Number(localStorage.getItem(key)); return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0; } catch { return 0; } };
const write = (key, value) => { try { localStorage.setItem(key, String(value)); } catch { /* Play remains available without storage. */ } };
const stored = key => { try { return localStorage.getItem(key); } catch { return null; } };
if (stored(saveKeys.migrated) !== '1') {
  const imported = migrateCampaign(read('pharma-crush-campaign-unlocked'), [0, 1, 2].map(i => read('pharma-crush-campaign-stars-' + i)));
  // Import once into a separate namespace. Never write to the earlier campaign.
  write(saveKeys.unlocked, Math.max(read(saveKeys.unlocked), imported.unlocked));
  imported.medals.forEach((n, i) => write(saveKeys.stars(i), Math.max(read(saveKeys.stars(i)), n)));
  write(saveKeys.migrated, 1);
}
const classes = new Map(data.classes.map(c => [c.id, c]));
const paint = {
  'ace-inhibitors': { ink: '#08734f', border: '#36b88a', short: 'ACE' },
  arb: { ink: '#7041ac', border: '#aa85e1', short: 'ARB' },
  'dhp-ccb': { ink: '#a94413', border: '#ee935d', short: 'CCB' },
  'beta-blockers': { ink: '#176494', border: '#5db0de', short: 'BETA' },
  statins: { ink: '#b13151', border: '#e27790', short: 'STAT' }
};
const tones = {'ace-inhibitors':['#23f1b0','#003b32'],arb:['#c28aff','#330853'],'dhp-ccb':['#ffba23','#521d03'],'beta-blockers':['#32d9ff','#002859'],statins:['#ff779e','#51092b']};
for(const [id,[color,ink]] of Object.entries(tones)){Object.assign(paint[id],{border:color,ink});classes.set(id,{...classes.get(id),color});}
const responses = {
  'ace-inhibitors': { title: 'Blood vessels relax.', detail: 'Less angiotensin II is formed.', shape: 'vessel', source: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f22bfb4d-dda6-4c7f-a485-cfb7710ef3de' },
  arb: { title: 'Blood vessels relax.', detail: 'Angiotensin II’s AT1 receptors are blocked.', shape: 'vessel', source: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9949448f-c3b9-44ee-94ed-c1aca8c90f39' },
  'dhp-ccb': { title: 'Arteries widen.', detail: 'Less calcium enters vascular smooth muscle.', shape: 'vessel', source: 'https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=356d67da-e879-4409-b8e5-fd06d78d361e&type=display' },
  'beta-blockers': { title: 'Heart rate slows.', detail: 'Beta-adrenergic receptors are blocked.', shape: 'heart', source: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e1bb16fa-4f72-44bc-bc33-d7653c13f55c' },
  statins: { title: 'Cholesterol synthesis falls.', detail: 'HMG-CoA reductase is inhibited.', shape: 'liver', source: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=0d12ae85-71bd-4818-a82d-fd068530bd87' }
};
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let motionOverride = stored(saveKeys.motion);
const state = {
  stageIndex: Math.min(stages.length - 1, read(saveKeys.selected), read(saveKeys.unlocked)), mode: 'guided', tutorial: 0, paused: false,
  unlocked: Math.min(stages.length - 1, read(saveKeys.unlocked)), medals: stages.map((_, i) => Math.min(3, read(saveKeys.stars(i)))),
  board: [], core: null, progress: [], score: 0, moves: 22, best: 0, charge: 0, hints: 3, scans: 2,
  total: read(saveKeys.total), playing: false, busy: false, won: false, selected: -1, marked: [], hits: [], bonusHits: [],
  focusIndex: 0, chain: 0, maxChain: 0, cleared: 0, rowSweeps: 0, chargesMade: 0, scanUntil: 0, large: read(saveKeys.large) === 1,
  reduced: motionOverride === null ? motionQuery.matches : motionOverride === '1',
  sound: read(saveKeys.sound) === 1
};
let uid = 0, scanTimer, effectTimer, milestoneTimer, effectQueue = [], audio, gesture = null, lastSwipe = 0;
const measureContext = document.createElement('canvas').getContext('2d');
const stage = () => stages[state.stageIndex];
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const duration = ms => state.reduced ? Math.min(ms, 90) : ms;
// The new bonus mechanic has its own records; earlier version best scores stay intact.
if(read(saveKeys.stars(8))>0 && state.unlocked<9){state.unlocked=9;write(saveKeys.unlocked,9);}
const bestKey = () => saveKeys.best(state.stageIndex, state.mode);
const activeCues = () => state.tutorial > 0 || state.mode === 'guided' || Date.now() < state.scanUntil;
const message = text => { $('message').textContent = text; };

function createBoard() {
  state.core = createCore({ pool: data.medications.filter(m => stage().classes.includes(m.classId)), makeTile: m => ({ ...m, uid: ++uid }) });
  state.board = state.core.generate();
}

let mapChapter = Math.floor(state.stageIndex / 3);
function renderRoute() {
  $('chapters').replaceChildren(...chapters.map((chapter, i) => {
    const button = document.createElement('button');
    button.textContent = '0' + (i + 1); button.title = chapter.name;
    button.setAttribute('aria-label', chapter.name + '. Chapter ' + (i + 1));
    button.setAttribute('aria-pressed', String(mapChapter === i));
    button.disabled = state.playing || state.busy;
    button.onclick = () => { mapChapter = i; renderRoute(); };
    return button;
  }));
  $('chapterName').textContent = chapters[mapChapter].name;
  $('chapterNote').textContent = chapters[mapChapter].subtitle;
  $('campaignStars').textContent = state.medals.reduce((a, b) => a + b, 0) + ' / 36 stars';
  $('route').replaceChildren(...stages.map((s, i) => {
    if (s.chapter !== mapChapter) return null;
    const button = document.createElement('button');
    button.disabled = i > state.unlocked || state.playing || state.busy;
    button.setAttribute('aria-current', state.stageIndex === i ? 'step' : 'false');
    button.setAttribute('aria-label', `Stage ${i + 1}: ${s.name}. ${i > state.unlocked ? 'Locked' : state.medals[i] + ' of 3 stars'}`);
    button.innerHTML = `<span class="stage-number">${s.icon}</span><span class="stage-name">${s.name}</span><span class="stage-stars${i > state.unlocked ? ' locked' : ''}">${i > state.unlocked ? 'LOCKED' : '★'.repeat(state.medals[i]) + '☆'.repeat(3 - state.medals[i])}</span>`;
    button.onclick = () => selectStage(i);
    return button;
  }).filter(Boolean));
}

function renderMission() {
  const current = stage(), active = phaseFor(current, state.progress);
  $('missionTitle').textContent = current.name;
  $('missionBrief').textContent = current.brief;
  $('campaignCount').textContent = state.medals.filter(Boolean).length + ' / 12 CLEARED';
  $('bossPhase').hidden = !current.sequential;
  $('bossPhase').textContent = active < 0 ? 'All phases complete!' : `PHASE ${active + 1} / ${current.goals.length} · ${current.goals[active].label}`;
  $('goals').replaceChildren(...current.goals.map((g, i) => {
    const n = state.progress[i] || 0, el = document.createElement('div');
    el.className = 'objective' + (n >= g.need ? ' done' : current.sequential ? i === active ? ' active' : i > active ? ' waiting' : '' : '');
    const head = document.createElement('div'); head.className = 'objective-head';
    const label = document.createElement('span'); label.textContent = g.label;
    const number = document.createElement('b'); number.textContent = `${n}/${g.need}${n >= g.need ? ' ✓' : ''}`;
    head.append(label, number);
    const bar = document.createElement('div'); bar.className = 'goal-track';
    bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', g.label);
    bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', String(g.need)); bar.setAttribute('aria-valuenow', String(n));
    const fill = document.createElement('i'); fill.style.width = n / g.need * 100 + '%'; bar.append(fill);
    el.append(head, bar); return el;
  }));
  $('sources').replaceChildren(...current.classes.map(id => {
    const link = document.createElement('a'); link.textContent = classes.get(id).name + ' ↗';
    link.href = responses[id].source; link.target = '_blank'; link.rel = 'noopener noreferrer'; return link;
  }));
  $('starGoal').textContent = '★★★ with ' + Math.ceil(current.moves * .4) + '+ moves left · ★★ with ' + Math.ceil(current.moves * .15) + '+.';
  renderNearbyGoals();
}

function renderNearbyGoals() {
  const current = stage(), active = phaseFor(current, state.progress);
  $('nearbyGoals').style.setProperty('--goal-count', current.goals.length);
  $('nearbyGoals').replaceChildren(...current.goals.map((goal, i) => {
    const n = state.progress[i] || 0, done = n >= goal.need;
    const chip = document.createElement('div');
    chip.className = 'goal-chip' + (done ? ' done' : '') + (current.sequential && i !== active && !done ? ' waiting' : '');
    chip.dataset.goal = i;
    chip.style.setProperty('--goal-color', activeCues() ? classes.get(goal.ids[0]).color : '#a8bdc7');
    chip.setAttribute('role', 'progressbar'); chip.setAttribute('aria-label', goal.label);
    chip.setAttribute('aria-valuemin', '0'); chip.setAttribute('aria-valuemax', String(goal.need)); chip.setAttribute('aria-valuenow', String(n));
    const label = document.createElement('span'); label.textContent = goal.short;
    const count = document.createElement('b'); count.textContent = done ? '✓' : n + '/' + goal.need;
    const track = document.createElement('i'); track.style.width = n / goal.need * 100 + '%';
    chip.append(label, count, track); return chip;
  }));
}

function hud() {
  if (state.score > state.best && state.playing && !state.tutorial) { state.best = state.score; write(bestKey(), state.best); }
  $('score').textContent = state.score.toLocaleString(); $('moves').textContent = state.moves;
  $('best').textContent = state.best.toLocaleString(); $('moves').parentElement.classList.toggle('low', state.moves <= 5);
  $('stageLabel').textContent = stage().icon + ' / ' + stage().name.toUpperCase();
  $('hint').querySelector('b').textContent = state.hints;
  $('scan').querySelector('b').textContent = Date.now() < state.scanUntil ? 'ON' : state.scans;
  $('blast').querySelector('b').textContent = state.charge >= 12 ? 'READY' : state.charge + '/12';
  $('chargeBar').style.width = state.charge / 12 * 100 + '%';
  $('blast').classList.toggle('ready', state.charge >= 12);
  $('hint').disabled = !state.playing || state.busy || state.paused || !state.hints;
  $('scan').disabled = !state.playing || state.busy || state.paused || !state.scans || Date.now() < state.scanUntil || state.mode === 'guided';
  $('scan').title = state.mode === 'guided' ? 'Class cues are already visible in Guided mode.' : 'Reveal colors and suffixes for seven seconds.';
  $('blast').disabled = !state.playing || state.busy || state.paused || state.charge < 12;
  $('blast').title = 'Clear the most common class for points. Does not complete objectives.';
  $('start').disabled = state.busy; $('pauseRun').hidden = !state.playing || !!state.tutorial; $('pauseRun').disabled = state.busy;
  $('practice').disabled = state.playing || state.busy; $('start').innerHTML = (state.playing ? 'Pause' : 'Let’s play') + ' <span aria-hidden="true">↗</span>';
  $('play').textContent = 'Play ' + stage().name + ' ↗';
  $('changeStage').hidden = !state.playing; $('changeStage').disabled = state.busy;
  for (const mode of ['guided', 'recall']) {
    $(mode).disabled = state.playing || state.busy; $(mode).setAttribute('aria-pressed', String(state.mode === mode));
  }
  $('welcome').hidden = state.playing || !$('result').hidden;
  $('tutorialCoach').hidden = !state.tutorial;
  $('nearbyGoals').hidden = !!state.tutorial;
  $('mission').hidden = !!state.tutorial;
  $('resumeRun').hidden = state.playing || !getSavedRun();
  $('resumeRun').disabled = state.busy;
  if (!state.playing) $('play').textContent = read(saveKeys.tutorial) ? 'Play ' + stage().name + ' →' : 'Learn by playing →';
  if (state.tutorial) { $('hint').disabled = true; $('scan').disabled = true; $('blast').disabled = true; $('changeStage').hidden = true; }
  renderRoute(); renderMission();
}

function renderLegend() {
  const colored = activeCues();
  $('legend').replaceChildren(...(state.tutorial ? stages[8].classes : stage().classes).map(id => {
    const el = document.createElement('span'), symbol = document.createElement('i');
    symbol.textContent = paint[id].short;
    symbol.style.setProperty('--c', colored ? classes.get(id).color : '#9cb3bb');
    el.append(symbol, document.createTextNode(classes.get(id).name));
    return el;
  }));
  if (!colored) { const note = document.createElement('em'); note.textContent = 'Class cues appear after a match. Scanner reveals them for 7s.'; $('legend').append(note); }
}

function renderBoard() {
  const focused = document.activeElement?.closest('#board .tile');
  if (focused) state.focusIndex = Number(focused.dataset.index);
  const colored = activeCues(), fragment = document.createDocumentFragment();
  state.board.forEach((med, i) => {
    const c = classes.get(med.classId), p = paint[med.classId], hit = state.hits.includes(i), bonus = state.bonusHits.includes(i), reveal = colored || hit;
    const tile = document.createElement('button');
    tile.className = 'tile' + (!reveal ? ' recall' : '') + (state.selected === i ? ' selected' : '') + (state.marked.includes(i) ? ' hint' : '') + (hit ? ' matching' : '') + (bonus ? ' swept' : '') + (med.charged ? ' charged' : '');
    tile.dataset.index = i; tile.dataset.uid = med.uid;
    tile.style.setProperty('--c', reveal ? p.border : '#9eafb4');
    tile.style.setProperty('--ink', p.ink); tile.style.setProperty('--glow', c.color);
    const name = med.displayName || med.genericName, [prefix, suffix] = splitSuffix(name, c.recognitionHint);
    const label = document.createElement('span'); label.className = 'drugname'; label.dataset.name = name;
    label.append(document.createTextNode(reveal ? prefix : name));
    if (reveal && suffix) { const strong = document.createElement('strong'); strong.textContent = suffix; label.append(strong); }
    const symbol = document.createElement('span'); symbol.className = 'class-symbol'; symbol.textContent = p.short; symbol.setAttribute('aria-hidden', 'true');
    tile.append(label, symbol);
    tile.setAttribute('aria-label', `${name}${reveal ? ', ' + c.name : ''}. Row ${Math.floor(i / 4) + 1}, column ${i % 4 + 1}.`);
    if (med.charged) {
      tile.setAttribute('aria-label', tile.getAttribute('aria-label') + ' Row charge: match this capsule to sweep its row.');
      tile.title = 'Row charge · an arcade reward, not drug strength';
    }
    tile.setAttribute('aria-pressed', String(state.selected === i)); tile.disabled = !state.playing || state.busy || state.paused;
    tile.tabIndex = i === state.focusIndex ? 0 : -1;
    fragment.append(tile);
  });
  $('board').replaceChildren(fragment);
  fitLabels(); renderLegend();
  if (focused && state.playing && !state.busy) tileAt(state.focusIndex)?.focus({ preventScroll: true });
}
const tileAt = i => $('board').querySelector(`[data-index="${i}"]`);
function render() { renderBoard(); hud(); }

function fitLabels() {
  for (const tile of $('board').children) {
    const label = tile.querySelector('.drugname');
    const style = getComputedStyle(tile), available = Math.max(1, tile.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 3);
    // Measure whole words before paint, including in inactive tabs. A gentle horizontal
    // condensation preserves readable letter height instead of breaking medication names.
    measureContext.font = '700 100px ' + style.fontFamily;
    const unit = measureContext.measureText(label.dataset.name).width / 100;
    const desired = state.large ? 24 : Math.min(22, Math.max(14, Math.floor(tile.clientWidth * .2)));
    const size = Math.min(desired, Math.floor(available / (unit * .82) * 4) / 4);
    label.style.fontSize = Math.max(9, size) + 'px';
    label.style.transform = 'scaleX(' + Math.min(1, available / (unit * Math.max(9, size))) + ')';
  }
  syncPan();
}
function syncPan() {
  const viewport = $('boardViewport'), overflow = viewport.scrollWidth - viewport.clientWidth;
  $('boardPan').hidden = !state.large || overflow <= 1;
  $('pan').value = overflow > 0 ? viewport.scrollLeft / overflow * 100 : 0;
}
function applyAccessibility() {
  document.documentElement.dataset.motion = state.reduced ? 'reduced' : 'full';
  $('board').classList.toggle('large', state.large);
  $('largeText').checked = state.large; $('reducedMotion').checked = state.reduced; $('sound').checked = state.sound;
  syncSound();
  if (state.reduced) { document.getAnimations().forEach(a => a.cancel()); $('fx').replaceChildren(); }
  fitLabels();
}
window.addEventListener('resize', fitLabels);
new ResizeObserver(fitLabels).observe($('boardViewport'));
document.fonts.ready.then(fitLabels);
$('boardViewport').addEventListener('scroll', syncPan, { passive: true });
$('pan').oninput = () => { const el = $('boardViewport'); el.scrollLeft = (el.scrollWidth - el.clientWidth) * Number($('pan').value) / 100; };
$('largeText').onchange = e => { state.large = e.target.checked; write(saveKeys.large, Number(state.large)); applyAccessibility(); if (state.large) message('Large Text is on. Use Board position below the tray to see every column.'); };
$('reducedMotion').onchange = e => { state.reduced = e.target.checked; motionOverride = String(Number(state.reduced)); write(saveKeys.motion, motionOverride); applyAccessibility(); };
motionQuery.addEventListener('change', e => { if (motionOverride === null) { state.reduced = e.matches; applyAccessibility(); } });

function sound(chain = 1, kind = 'match') {
  if (!state.sound) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    const start = audio.currentTime, base = kind === 'invalid' ? 150 : 330 * Math.pow(2, Math.min(chain - 1, 7) / 12);
    const notes = kind === 'win' ? [1,1.25,1.5,2,1.875,2.5,3] : kind === 'goal' ? [1, 1.5, 2] : kind === 'invalid' ? [1, .85] : [1, 1.25, 1.5];
    notes.forEach((ratio, i) => {
      const oscillator = audio.createOscillator(), gain = audio.createGain(), at = start + i * (kind === 'win' ? .095 : .065) + (kind === 'goal' ? .12 : 0);
      oscillator.type = kind === 'invalid' ? 'sine' : 'triangle'; oscillator.frequency.value = base * ratio;
      gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(.045, at + .008);
      gain.gain.exponentialRampToValueAtTime(.0001, at + .25);
      oscillator.connect(gain); gain.connect(audio.destination); oscillator.start(at); oscillator.stop(at + .27);
    });
  } catch { /* Unsupported or blocked audio never interrupts a run. */ }
}
function syncSound() {
  $('sound').checked = state.sound;
  $('soundQuick').setAttribute('aria-pressed', String(state.sound));
  $('soundQuick').setAttribute('aria-label', state.sound ? 'Turn sound off' : 'Turn sound on');
  $('soundQuick').querySelector('span').textContent = state.sound ? 'Sound on' : 'Sound off';
}
function setSound(enabled) {
  state.sound = enabled; write(saveKeys.sound, Number(state.sound)); syncSound(); sound();
}
$('sound').onchange = e => setSound(e.target.checked);
$('soundQuick').onclick = () => setSound(!state.sound);

function responseArt(shape, color) {
  const base = `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="50" cy="40" r="37" fill="${color}" opacity=".07"/>`;
  const drawings = {
    vessel: `<path d="M6 14Q50 27 94 14M6 66Q50 53 94 66" stroke="${color}" stroke-width="7" stroke-linecap="round"/><path d="M18 40h60m-9-8 9 8-9 8" stroke="${color}" stroke-width="3"/><circle cx="33" cy="40" r="5" fill="#ff6978"/><circle cx="52" cy="40" r="5" fill="#ff6978"/>`,
    heart: `<path d="M50 68C9 44 8 17 30 13Q44 11 50 24Q62 8 78 16C102 36 76 56 50 68Z" fill="#ff6978"/><path d="M22 40h16l5-11 9 24 7-13h18" stroke="#fff6df" stroke-width="2.5" stroke-linejoin="round"/>`,
    liver: `<path d="M10 25Q48 5 89 24L78 49Q49 75 15 55Z" fill="#b57e73" stroke="#e3a590" stroke-width="2"/><circle cx="34" cy="38" r="5" fill="${color}"/><circle cx="51" cy="34" r="4" fill="${color}"/><path d="M67 34v17m-6-5 6 5 6-5" stroke="#fff1b4" stroke-width="3"/>`
  };
  return base + drawings[shape] + '</svg>';
}
function showNextEffect() {
  if (!effectQueue.length) { effectTimer = null; return; }
  const id = effectQueue.shift(), effect = responses[id], c = classes.get(id);
  $('effectClass').textContent = c.name.toUpperCase() + ' · ' + c.recognitionHint;
  $('effectTitle').textContent = effect.title; $('effectDetail').textContent = effect.detail;
  $('effect').style.setProperty('--response-color', c.color);
  $('responseArt').innerHTML = responseArt(effect.shape, c.color);
  $('responseArt').classList.add('active');
  effectTimer = setTimeout(showNextEffect, 1800);
}
function showEffects(ids) {
  // Keep the visible response synchronized with this clear, even during long chains.
  clearTimeout(effectTimer); effectTimer = null;
  effectQueue = [...new Set(ids)];
  if (effectQueue.length) showNextEffect();
}
function resetEffects() {
  clearTimeout(effectTimer); effectTimer = null; effectQueue = [];
  $('fx').replaceChildren(); $('combo').textContent = 'MAKE A CONNECTION'; $('combo').classList.remove('active');
  $('effectClass').textContent = 'BODY RESPONSE'; $('effectTitle').textContent = 'Every class has a connection.';
  $('effectDetail').textContent = 'Make a match to see it in action.';
  $('responseArt').classList.remove('active');
  $('effect').style.removeProperty('--response-color');
  $('responseArt').innerHTML = '<svg viewBox="0 0 100 70"><path d="M4 36h23l9-19 15 37 11-18h34" fill="none" stroke="currentColor" stroke-width="3"/></svg>';
}
function celebrateGoals(indices) {
  if (!indices.length) return;
  clearTimeout(milestoneTimer);
  $('milestoneTitle').textContent = stage().sequential ? 'Phase connected!' : indices.length > 1 ? 'Connections complete!' : 'Connection complete!';
  $('milestoneDetail').textContent = indices.map(i => stage().goals[i].label).join(' · ');
  $('milestone').hidden = false;
  sound(4, 'goal');
  animateElement($('milestone'), [{ transform: 'translateY(7px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 220, easing: 'ease-out' });
  for (const i of indices) {
    const chip = $('nearbyGoals').querySelector(`[data-goal="${i}"]`);
    animateElement(chip, [{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: .4 }, { transform: 'scale(1)' }], { duration: 440, easing: 'ease-out' });
  }
  milestoneTimer = setTimeout(() => { $('milestone').hidden = true; }, 2400);
}
function animateElement(el, frames, options) {
  if (state.reduced || !el?.animate) return;
  const animation = el.animate(frames, options);
  animation.finished.catch(() => {});
  return animation;
}
function bursts(indices, points, chain, bonus = []) {
  const bounds = $('playfield').getBoundingClientRect();
  const centers = indices.map(i => { const r = tileAt(i).getBoundingClientRect(); return { x: r.x - bounds.x + r.width / 2, y: r.y - bounds.y + r.height / 2, color: bonus.includes(i) ? '#ffd166' : classes.get(state.board[i].classId).color }; });
  matchShow(chain,indices.length,bonus.length);
  const center = centers[Math.floor(centers.length / 2)];
  if (!state.reduced) for (const c of centers.slice(0, 8)) for (let i = 0; i < 7; i++) {
    const el = document.createElement('i'); el.className = 'particle'; el.style.setProperty('--p', c.color);
    el.style.left = c.x + 'px'; el.style.top = c.y + 'px'; $('fx').append(el);
    const angle = (i / 7) * Math.PI * 2 + chain, distance = 25 + Math.random() * 42;
    const animation = animateElement(el, [{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(angle) * distance}px,${Math.sin(angle) * distance + 16}px) rotate(160deg) scale(.1)`, opacity: 0 }], { duration: 540, easing: 'cubic-bezier(.1,.65,.3,1)', fill: 'forwards' });
    animation?.finished.catch(() => {}).finally(() => el.remove());
  }
  const el = document.createElement('span'); el.className = 'score-popup'; el.textContent = (chain>1?'×'+chain+'  ':'')+'+'+points.toLocaleString();
  el.style.left = Math.max(55, Math.min(bounds.width - 75, center.x)) + 'px'; el.style.top = center.y + 'px';
  el.style.transform = 'translate(-50%,-50%)'; $('fx').append(el);
  if (state.reduced) setTimeout(() => el.remove(), 400);
  else animateElement(el, [{ transform: 'translate(-50%,0) scale(.7)', opacity: 0 }, { transform: 'translate(-50%,-16px) scale(1.15)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-60px) scale(1)', opacity: 0 }], { duration: 850, easing: 'ease-out', fill: 'forwards' })?.finished.catch(() => {}).finally(() => el.remove());
}
function positions() { return new Map([...$('board').children].map(el => [el.dataset.uid, el.getBoundingClientRect()])); }
function animateSwap(before) {
  if (state.reduced) return;
  for (const el of $('board').children) {
    const old = before.get(el.dataset.uid), now = el.getBoundingClientRect();
    if (old && (old.x !== now.x || old.y !== now.y)) animateElement(el, [{ transform: `translate(${old.x - now.x}px,${old.y - now.y}px)` }, { transform: 'translate(0,0)' }], { duration: 180, easing: 'cubic-bezier(.2,.7,.3,1)' });
  }
}
function animateFalls(falls) {
  if (state.reduced) return;
  const rowStep = parseFloat(getComputedStyle($('board')).rowGap) + tileAt(0).getBoundingClientRect().height;
  for (const fall of falls) animateElement(tileAt(fall.to), [{ transform: `translateY(${-fall.distance * rowStep}px)`, opacity: fall.fresh ? 0 : 1 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 340, easing: 'cubic-bezier(.16,.75,.3,1.05)' });
}
function animateRowSweeps(rows) {
  if (state.reduced) return;
  const bounds = $('playfield').getBoundingClientRect();
  for (const row of rows) {
    const left = tileAt(row * 4).getBoundingClientRect(), right = tileAt(row * 4 + 3).getBoundingClientRect();
    const line = document.createElement('i'); line.className = 'row-sweep';
    line.style.left = left.left - bounds.left + 'px'; line.style.top = left.top - bounds.top + left.height / 2 + 'px';
    line.style.width = right.right - left.left + 'px'; $('fx').append(line);
    animateElement(line, [{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: .55 }, { transform: 'scaleX(1)', opacity: 0 }], { duration: 420, easing: 'ease-out' })?.finished.catch(() => {}).finally(() => line.remove());
  }
}

function prepareStage() {
  document.querySelector('#welcome strong').textContent='Find your flow.';
  document.querySelectorAll('.partyRain').forEach(el=>el.remove());
  state.progress = stage().goals.map(() => 0); state.score = 0; state.moves = stage().moves;
  state.charge = 0; state.hints = 3; state.scans = 2; state.best = read(bestKey());
  state.selected = -1; state.marked = []; state.hits = []; state.bonusHits = []; state.focusIndex = 0; state.won = false;
  state.maxChain = 0; state.cleared = 0; state.chain = 0; state.rowSweeps = 0; state.chargesMade = 0;
  clearTimeout(milestoneTimer); $('milestone').hidden = true;
  clearTimeout(scanTimer); state.scanUntil = 0; $('result').hidden = true;
  resetEffects(); createBoard(); render();
}
function selectStage(index) {
  if (state.playing || state.busy || index > state.unlocked) return;
  state.stageIndex = index; mapChapter = stage().chapter; write(saveKeys.selected, index); prepareStage();
}
function start() {
  if (state.busy) return;
  state.tutorial = 0; state.paused = false; $('pauseOverlay').hidden = true; clearRun();
  state.playing = true; mapChapter = stage().chapter; write(saveKeys.selected, state.stageIndex); prepareStage(); saveRun();
  if (state.sound) sound(1);
  $('settings').open = false;
  message(state.mode === 'recall' ? 'Recall mode: match classes from the names. Successful matches reveal suffixes.' : 'Swipe a capsule, or tap two neighbors. Match a class, not identical names.');
  if (window.innerWidth <= 700) document.querySelector('.arena').scrollIntoView({ behavior: state.reduced ? 'instant' : 'smooth', block: 'start' });
}
function showMap() {
  if (state.busy) return;
  if (state.playing && !state.tutorial) saveRun();
  state.playing = false; state.paused = false; state.tutorial = 0; $('pauseOverlay').hidden = true; mapChapter = stage().chapter; prepareStage(); message('Choose your next connection. Your campaign stars are saved.');
  if (window.innerWidth <= 700) document.querySelector('.setup').scrollIntoView({ behavior: state.reduced ? 'instant' : 'smooth' });
}
function finish() {
  clearRun();
  state.won = phaseFor(stage(), state.progress) === -1;
  if (state.won) {
    const award = awardStage(state.stageIndex, state.moves, state.medals, state.unlocked);
    state.medals = award.medals; state.unlocked = award.unlocked;
    write(saveKeys.stars(state.stageIndex), state.medals[state.stageIndex]); write(saveKeys.unlocked, state.unlocked);
    sound(3, 'win');
  }
  state.playing = false; clearTimeout(scanTimer); state.scanUntil = 0; state.selected = -1; state.marked = [];
  $('result').hidden = false;
  const earned = state.won ? starsFor(stage(), state.moves) : 0;
  $('resultStars').textContent = earned ? '★'.repeat(earned) + '☆'.repeat(3 - earned) : '✧';
  $('resultStars').setAttribute('aria-label', earned + ' of 3 stars earned');
  $('resultLabel').textContent = state.won ? 'BRILLIANT CONNECTIONS' : 'ANOTHER CHAIN AWAITS';
  $('resultTitle').textContent = state.won ? state.stageIndex === stages.length - 1 && state.medals.every(Boolean) ? 'Campaign complete!' : state.stageIndex === stages.length - 1 ? 'Finale cleared!' : state.stageIndex % 3 === 2 ? 'Chapter complete!' : 'Stage cleared!' : 'So close. One more run?';
  $('summary').textContent = `${state.score.toLocaleString()} points · ${state.moves} moves left. ` + (state.won ? state.stageIndex < stages.length - 1 ? stages[state.stageIndex + 1].name + ' is ready for you.' : 'The final circuit is connected. Replay any stage to collect all 36 stars.' : 'Target the remaining effects to complete this stage.');
  const run = document.createElement('span'); run.className = 'run-highlight';
  run.textContent = `Best chain ×${state.maxChain} · ${state.cleared} capsules cleared`;
  if (state.rowSweeps) run.textContent += ` · ${state.rowSweeps} row ${state.rowSweeps === 1 ? 'sweep' : 'sweeps'}`;
  $('summary').append(run);
  $('replay').textContent = 'Replay this stage';
  $('again').textContent = state.won && state.stageIndex < stages.length - 1 ? 'Next stage ↗' : 'Play again ↗';
  renderCampaignSummary();
  render();
  message(state.won ? 'Stage cleared! Your stars and next stage are saved.' : 'No moves left. Your best score is saved.');
  winShow(earned);
  $('result').focus({ preventScroll: true });
  $('result').scrollIntoView({ behavior: state.reduced ? 'instant' : 'smooth', block: 'nearest' });
}

async function resolve(initial = null, blast = false, preferred = []) {
  let chain = 0, hits = initial || state.core.matches(state.board);
  const turn = createTurn(stage(), state.progress);
  while (hits.length && chain < 24) {
    chain++; state.chain = chain; state.maxChain = Math.max(state.maxChain, chain); state.hits = hits;
    const plan = blast ? { cleared: hits, bonus: [], charges: [], sweptRows: [] }
      : planChargeClear(state.board, state.core.groups(state.board), { columns: state.core.columns, preferred: chain === 1 ? preferred : [] });
    state.bonusHits = plan.bonus;
    const matched = hits.map(i => state.board[i]), oldPhase = phaseFor(stage(), state.progress);
    const before = state.progress;
    state.progress = creditMatches(stage(), before, matched, { blast, turn });
    const milestones = newlyCompletedGoals(stage(), before, state.progress);
    const tally = pointsForClear(hits.length, plan.bonus.length, chain), points = tally.total;
    state.score += points; state.total += plan.cleared.length; state.cleared += plan.cleared.length;
    state.rowSweeps += plan.sweptRows.length; state.chargesMade += plan.charges.length;
    state.board = applyCharges(state.board, plan.charges);
    if (!blast) state.charge = Math.min(12, state.charge + hits.length);
    write(saveKeys.total, state.total);
    const ids = [...new Set(matched.map(m => m.classId))]; showEffects(ids);
    $('combo').textContent = chain === 1 ? hits.length >= 4 ? 'BEAUTIFUL CONNECTION' : 'NICE CONNECTION' : `CHAIN ×${chain} · ${chain >= 4 ? 'UNSTOPPABLE!' : chain >= 3 ? 'CRUSHING IT!' : 'KEEP IT FLOWING'}`;
    $('combo').classList.add('active');
    if (plan.sweptRows.length) $('combo').textContent = (chain > 1 ? 'CHAIN ×' + chain + ' · ' : '') + 'ROW SWEEP!';
    else if (plan.charges.length) $('combo').textContent = (chain > 1 ? 'CHAIN ×' + chain + ' · ' : '') + 'ROW CHARGE READY';
    message(`${chain > 1 ? 'Chain ×' + chain + '! ' : ''}${ids.map(id => classes.get(id).name).join(' + ')} · +${points.toLocaleString()}` + (blast ? ' · Bonus points; mission progress needs matches.' : ''));
    if (plan.sweptRows.length) message($('message').textContent + ` · Row sweep +${tally.sweep}: bonus clears do not count toward mission targets.`);
    else if (plan.charges.length) message($('message').textContent + ' · Row charge earned! Match the ↔ capsule to sweep its row.');
    render(); sound(chain);
    celebrateGoals(milestones);
    await sleep(duration(chain === 1 ? 360 : chain < 4 ? 280 : 160)); // Keep each suffix readable as chains accelerate.
    animateRowSweeps(plan.sweptRows);
    bursts(plan.cleared, points, chain, plan.bonus);
    if (!state.reduced) plan.cleared.forEach(i => tileAt(i).classList.add('burst'));
    await sleep(duration(chain === 1 ? 150 : 120));
    const collapsed = state.core.collapse(state.board, plan.cleared); state.board = collapsed.board; state.hits = []; state.bonusHits = [];
    render(); animateFalls(collapsed.falls);
    await sleep(duration(chain === 1 ? 340 : chain < 4 ? 260 : 160));
    if (!blast && oldPhase !== phaseFor(stage(), state.progress) && stage().sequential) message('Phase complete! Next: ' + (stage().goals[phaseFor(stage(), state.progress)]?.label || 'all connections made.'));
    hits = state.core.matches(state.board);
  }
  if (hits.length || !state.core.legalMoves(state.board).length) {
    const hadCharges = state.board.some(m => m.charged);
    state.board = carryCharges(state.board, state.core.generate()); render();
    message(hadCharges ? 'Fresh tray! Your row charges carried over.' : 'Fresh tray! New connections are ready.');
    await sleep(duration(150));
  }
}

async function move(a, b) {
  if (!state.playing || state.busy || state.paused || !state.core.adjacent(a, b)) return;
  state.busy = true; state.selected = -1; state.marked = [];
  const before = positions(), original = state.board, next = state.core.attempt(original, a, b);
  state.focusIndex = b; state.board = next || state.core.swap(original, a, b); render(); animateSwap(before);
  try {
    await sleep(duration(185));
    if (!next) {
      const backwards = positions(); state.board = original; render(); animateSwap(backwards); sound(1, 'invalid');
      message('No connection yet. Try three from the same class. No move lost.');
      await sleep(duration(185)); return;
    }
    if (state.tutorial) { await tutorialMatch(); return; }
    state.moves--; await resolve(null, false, [b, a]);
  } catch (error) {
    console.error(error); state.board = state.core.generate(); state.hits = []; state.bonusHits = [];
    message('A fresh tray is ready. Your campaign progress is safe.');
  } finally {
    state.busy = false;
    if (!state.tutorial && next && (phaseFor(stage(), state.progress) === -1 || state.moves <= 0)) finish();
    else if (state.tutorial) render();
    else { saveRun(); render(); if (document.activeElement === document.body) tileAt(state.focusIndex)?.focus({ preventScroll: true }); }
  }
}
function tap(index) {
  if(state.playing&&!state.busy&&!state.paused&&window.inspectPharmaTile?.(index))return;
  if (!state.playing || state.busy || state.paused) return;
  state.focusIndex = index;
  if (state.selected === index) state.selected = -1;
  else if (state.selected >= 0 && state.core.adjacent(state.selected, index)) { void move(state.selected, index); return; }
  else state.selected = index;
  renderBoard();
}
$('board').addEventListener('click', e => { const tile = e.target.closest('[data-index]'); if (tile && (e.detail === 0 || performance.now() - lastSwipe > 350)) tap(Number(tile.dataset.index)); });
$('board').addEventListener('pointerdown', e => {
  const tile = e.target.closest('[data-index]');
  if (!tile || !state.playing || state.busy || state.paused || (e.pointerType === 'mouse' && e.button !== 0)) return;
  if (gesture) { gesture = null; return; } // Ignore multi-touch gestures.
  gesture = { index: Number(tile.dataset.index), x: e.clientX, y: e.clientY, id: e.pointerId };
  $('board').setPointerCapture?.(e.pointerId);
});
$('board').addEventListener('pointercancel', () => { gesture = null; });
$('board').addEventListener('pointerup', e => {
  if (!gesture || gesture.id !== e.pointerId) return;
  const g = gesture; gesture = null;
  if ($('board').hasPointerCapture?.(e.pointerId)) $('board').releasePointerCapture(e.pointerId);
  const dx = e.clientX - g.x, dy = e.clientY - g.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) { lastSwipe = performance.now(); tap(g.index); return; }
  if($('inspectMed').getAttribute("aria-pressed")==="true"){lastSwipe=performance.now();return;}
  const neighbor = g.index + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 4 * Math.sign(dy));
  lastSwipe = performance.now(); void move(g.index, neighbor);
});
$('board').addEventListener('keydown', e => {
  const tile = e.target.closest('[data-index]'); if (!tile || state.busy || !state.playing) return;
  const i = Number(tile.dataset.index), deltas = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 };
  if (e.key === 'Escape') { state.selected = -1; renderBoard(); e.preventDefault(); e.stopPropagation(); return; }
  if (!(e.key in deltas)) return;
  e.preventDefault(); const next = i + deltas[e.key];
  if (!state.core.adjacent(i, next)) return;
  if (e.shiftKey) { void move(i, next); return; }
  state.focusIndex = next;
  tile.tabIndex = -1; tileAt(next).tabIndex = 0; tileAt(next).focus();
});

$('hint').onclick = () => {
  if (!state.playing || state.busy || state.paused || !state.hints) return;
  const pair = state.core.legalMoves(state.board)[0];
  if (pair) { state.hints--; state.marked = pair; state.selected = -1; message('Swap the two outlined capsules. Different names, one class.'); saveRun(); render(); }
};
$('scan').onclick = () => {
  if (!state.playing || state.busy || state.paused || !state.scans || activeCues()) return;
  state.scans--; state.scanUntil = Date.now() + 7000;
  message('Scanner on: class colors and suffixes are visible for 7 seconds.'); saveRun(); render();
  scanTimer = setTimeout(() => { state.scanUntil = 0; render(); }, 7000);
};
$('blast').onclick = async () => {
  if (!state.playing || state.busy || state.paused || state.charge < 12) return;
  state.busy = true; state.charge = 0; state.selected = -1; state.marked = [];
  const counts = new Map(); state.board.forEach(m => counts.set(m.classId, (counts.get(m.classId) || 0) + 1));
  const id = [...counts].sort((a, b) => b[1] - a[1])[0][0];
  const hits = state.board.flatMap((m, i) => m.classId === id ? [i] : []);
  try { await resolve(hits, true); }
  finally { state.busy = false; saveRun(); render(); }
};
for (const mode of ['guided', 'recall']) $(mode).onclick = () => {
  if (state.playing || state.busy) return; state.mode = mode; prepareStage();
  message(mode === 'recall' ? 'Recall: read the complete names. Match to reveal the suffix connection.' : 'Guided: borders, class labels and colored suffixes help you connect.');
};
$('start').onclick = $('play').onclick = () => { if (state.playing) { pauseRun(); } else if (!read(saveKeys.tutorial)) startTutorial(); else start(); };
$('practice').onclick = startTutorial;
$('replay').onclick = start;
$('changeStage').onclick = $('resultMap').onclick = showMap;
$('again').onclick = () => { if (state.won && state.stageIndex < stages.length - 1) state.stageIndex++; else if (state.won && !state.medals.every(Boolean)) state.stageIndex = state.medals.findIndex(n => !n); start(); };
document.addEventListener('pointerdown', e => { if (!$('settings').contains(e.target)) $('settings').open = false; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { $('settings').open = false; if (state.playing && !state.busy && !state.tutorial) { e.preventDefault(); state.paused ? resumePause() : pauseRun(); } } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { gesture = null; audio?.suspend().catch(() => {}); } else if (state.sound) audio?.resume().catch(() => {}); });
applyAccessibility(); prepareStage();
if (getSavedRun()) message("Your unfinished run is ready. Choose Resume run to continue.");
