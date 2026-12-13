// Complete campaign flow: optional practice, checkpoints, saved runs and a finale.
function getSavedRun() {
  try {
    const saved = validateRun(JSON.parse(stored(saveKeys.run)), data.medications);
    if (!saved || saved.stageIndex > state.unlocked) return null;
    const core = createCore({ pool: data.medications.filter(m => stages[saved.stageIndex].classes.includes(m.classId)) });
    return core.matches(saved.board).length || !core.legalMoves(saved.board).length ? null : saved;
  } catch { return null; }
}
function clearRun() { try { localStorage.removeItem(saveKeys.run); } catch {} }
function saveRun() {
  if (!state.playing || state.tutorial || state.busy || phaseFor(stage(), state.progress) < 0 || !state.moves) return;
  const run = { version: 1 };
  for (const key of ['stageIndex', 'mode', 'moves', 'score', 'progress', 'charge', 'hints', 'scans', 'maxChain', 'cleared', 'rowSweeps', 'chargesMade']) run[key] = state[key];
  run.board = state.board.map(m => ({ id: m.id, charged: !!m.charged }));
  write(saveKeys.run, JSON.stringify(run));
}
function resumeSavedRun() {
  const saved = getSavedRun();
  if (!saved || state.busy) return;
  state.tutorial = 0; state.paused = false; state.playing = true;
  state.stageIndex = saved.stageIndex; state.mode = saved.mode; mapChapter = stage().chapter;
  prepareStage();
  for (const key of ['moves', 'score', 'progress', 'charge', 'hints', 'scans', 'maxChain', 'cleared', 'rowSweeps', 'chargesMade']) state[key] = saved[key];
  state.board = saved.board.map(m => ({ ...m, uid: ++uid }));
  render(); message('Welcome back. Your connections, row charges and remaining moves are ready.');
  $('board').scrollIntoView({ behavior: state.reduced ? 'instant' : 'smooth', block: 'center' });
}
function pauseRun() {
  if (!state.playing || state.busy || state.tutorial) return;
  saveRun(); state.paused = true; state.selected = -1; render();
  $('pauseNote').textContent = getSavedRun() ? 'This run is saved on your device.' : 'Keep this tab open to continue. Device storage is unavailable.';
  $('pauseOverlay').hidden = false; $('pauseOverlay').showModal();
  $('resumePause').focus();
}
function closePause() { $('pauseOverlay').close(); $('pauseOverlay').hidden = true; state.paused = false; }
function resumePause() {
  closePause(); render(); tileAt(state.focusIndex)?.focus({ preventScroll: true });
}
$('resumeRun').onclick = resumeSavedRun;
$('pauseRun').onclick = pauseRun;
$('resumePause').onclick = resumePause;
$('restartPause').onclick = () => { closePause(); start(); };
$('mapPause').onclick = () => { closePause(); showMap(); };
$('pauseOverlay').addEventListener('cancel', e => { e.preventDefault(); resumePause(); });
window.addEventListener('pagehide', saveRun);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveRun(); });

function renderCampaignSummary() {
  const complete = state.medals.every(Boolean), finale = state.won && state.stageIndex === stages.length - 1;
  $('campaignSummary').hidden = !finale;
  if (!finale) return;
  const title = document.createElement('b');
  title.textContent = state.medals.reduce((a, b) => a + b, 0) + ' / 36 stars collected';
  const note = document.createElement('p');
  note.textContent = complete ? 'All twelve circuits connected. Your next challenge: earn every star, or play in Recall.' : 'Your finale is complete. Connect the remaining stages to finish the full collection.';
  const grid = document.createElement('div'); grid.className = 'finale-grid';
  stages.forEach((s, i) => {
    const button = document.createElement('button');
    const n = state.medals[i];
    button.innerHTML = `<span>${s.icon}</span><b>${s.name}</b><small>${'★'.repeat(n)}${'☆'.repeat(3 - n)}</small>`;
    button.disabled = i > state.unlocked;
    button.setAttribute('aria-label', s.name + ', ' + n + ' of 3 stars. Replay stage.');
    button.onclick = () => { state.playing = false; selectStage(i); start(); };
    grid.append(button);
  });
  $('campaignSummary').replaceChildren(title, note, grid);
  if (finale && !complete) $('again').textContent = 'Find the missing connections →';
  if (complete) $('again').textContent = 'Replay the finale →';
}

function practiceBoard(step) {
  const ids = stages[8].classes;
  const make = (classId, n) => {
    const meds = data.medications.filter(m => m.classId === classId);
    return { ...meds[n % meds.length], uid: ++uid };
  };
  const board = Array.from({ length: 32 }, (_, i) => make(ids[(i % 4 + Math.floor(i / 4)) % 5], i));
  const put = (indices, classId) => indices.forEach((i, n) => { board[i] = make(classId, n); });
  if (step === 1) { put([8, 9, 14], 'ace-inhibitors'); put([10], 'arb'); }
  if (step === 2) { put([8, 9, 11, 14], 'ace-inhibitors'); put([10], 'arb'); }
  if (step === 3) {
    put([8, 13, 16], 'ace-inhibitors'); put([12], 'arb');
    board[8].charged = true;
    if (practiceCharge) board[8] = { ...practiceCharge, uid: ++uid };
  }
  return board;
}
let practiceCharge = null;
function setPracticeStep(step) {
  state.tutorial = step; state.hits = []; state.bonusHits = []; state.selected = -1;
  state.core = createCore({ pool: data.medications.filter(m => stages[8].classes.includes(m.classId)), makeTile: m => ({ ...m, uid: ++uid }) });
  state.board = practiceBoard(step); state.marked = step === 3 ? [12, 13] : [10, 14];
  const copy = [
    ['Same class. Different names.', 'Swap the outlined capsules to connect three ACE inhibitors. Watch the -pril suffixes.'],
    ['Four in a line. A little extra spark.', 'Swap the outlined capsules to connect four. One capsule keeps a golden row charge.'],
    ['Charge it. Match it. Sweep it.', 'Connect your golden capsule with its class. The whole row sweeps away for bonus points.']
  ][step - 1];
  $('tutorialStep').textContent = 'PRACTICE ' + step + ' / 3';
  $('tutorialTitle').textContent = copy[0]; $('tutorialDetail').textContent = copy[1];
  message('Practice has no move limit. Follow the two outlined capsules, or explore another swap.');
  render();
}
function startTutorial() {
  if (state.playing || state.busy) return;
  state.playing = true; state.paused = false; practiceCharge = null;
  prepareStage(); setPracticeStep(1);
  $('tutorialCoach').scrollIntoView({ behavior: state.reduced ? 'instant' : 'smooth', block: 'start' });
}
async function tutorialMatch() {
  const step = state.tutorial, hits = state.core.matches(state.board);
  const plan = planChargeClear(state.board, state.core.groups(state.board), { preferred: [10] });
  state.hits = hits; state.bonusHits = plan.bonus;
  state.board = applyCharges(state.board, plan.charges);
  if (plan.charges.length) practiceCharge = state.board[plan.charges[0]];
  const correct = step === 1 ? hits.some(i => state.board[i].classId === 'ace-inhibitors') : step === 2 ? plan.charges.length > 0 : plan.sweptRows.length > 0;
  const points = pointsForClear(hits.length, plan.bonus.length, 1).total;
  state.score += points; render(); showEffects(hits.map(i => state.board[i].classId)); sound(step);
  await sleep(duration(440)); animateRowSweeps(plan.sweptRows); bursts(plan.cleared, points, 1, plan.bonus);
  if (!state.reduced) plan.cleared.forEach(i => tileAt(i).classList.add('burst'));
  await sleep(duration(500));
  if (correct && step === 3) {
    write(saveKeys.tutorial, 1); state.tutorial = 0; state.playing = false; prepareStage();
    $('play').textContent = 'Start the campaign →';
    message('You have got the flow! Match classes for connections. Cascades and row sweeps build your score.');
    partyShower($('welcome'),38); $('welcome').querySelector('strong').textContent='Practice complete!'; sound(3, 'win'); $('play').focus({ preventScroll: true });
  } else setPracticeStep(correct ? step + 1 : step);
}
$('skipTutorial').onclick = () => {
  if (state.busy) return;
  write(saveKeys.tutorial, 1); state.tutorial = 0; state.playing = false; start();
};
