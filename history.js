/* Saved Stroke Review history. Text only, on this device: no video, no images. */
const historyKeys = { reviews: 'kdbc-stroke-reviews-v1', draft: 'kdbc-stroke-review-draft-v1' };
const historyState = { currentId: null, keepForNextClip: false };
const historyStatuses = { '': 'Not checked yet', held: 'Correction held', working: 'Still working on it' };

function readHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(historyKeys.reviews) || '[]');
    return Array.isArray(saved) ? saved.map(cleanReview).filter(Boolean) : [];
  } catch { return []; }
}

function writeHistory(reviews) {
  try {
    localStorage.setItem(historyKeys.reviews, JSON.stringify(reviews));
    return true;
  } catch { return false; }
}

// Keeps only known fields, so a damaged or edited backup file cannot break the page.
function cleanReview(item) {
  if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(item.date)) return null;
  const text = (value, max = 200) => typeof value === 'string' ? value.slice(0, max) : '';
  const list = value => Array.isArray(value) ? value : [];
  return {
    id: text(item.id, 60),
    name: text(item.name),
    date: item.date,
    savedAt: Number(item.savedAt) || 0,
    camera: text(item.camera),
    depth: ['1', '2', '3'].includes(String(item.depth)) ? String(item.depth) : '2',
    style: ['quick', 'coach', 'detailed'].includes(item.style) ? item.style : 'coach',
    strengths: list(item.strengths).filter(id => typeof id === 'string').slice(0, 60),
    corrections: list(item.corrections).filter(id => typeof id === 'string').slice(0, 60),
    priorities: list(item.priorities).filter(p => p && typeof p === 'object').slice(0, 3).map(p => ({
      title: text(p.title), phase: text(p.phase), cue: text(p.cue), status: Object.hasOwn(historyStatuses, p.status) ? p.status : ''
    })),
    note: text(item.note, 5000),
    message: text(item.message, 10000)
  };
}

const paddlerKey = name => name.trim().toLowerCase().replace(/\s+/g, ' ');
const paddlerTitle = name => name.trim() || 'Unnamed paddler';
const newestFirst = (a, b) => b.date.localeCompare(a.date) || b.savedAt - a.savedAt;

function localDay() {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
}

function niceDay(day) {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date).toLocaleDateString('en-CA', { day: 'numeric', month: 'short', year: 'numeric' });
}

/* ---------- saving ---------- */
function saveCurrentReview() {
  if (!state.result || !state.selectedCorrections.length) return;
  const reviews = readHistory();
  const name = els.paddlerName.value.trim();
  let existing = reviews.find(item => item.id === historyState.currentId);
  // A different name means a different paddler, so start a new entry.
  if (existing?.name && paddlerKey(existing.name) !== paddlerKey(name)) existing = null;
  const review = {
    id: existing?.id || `review-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    date: existing?.date || localDay(),
    savedAt: existing?.savedAt || Date.now(),
    camera: els.cameraAngle.value,
    depth: els.priorityDepth.value,
    style: document.getElementById('feedbackStyle')?.value || 'coach',
    strengths: [...state.selectedStrengths],
    corrections: [...state.selectedCorrections],
    priorities: state.result.priorities.map(p => ({
      title: p.title, phase: p.phaseTitle, cue: p.cue,
      status: existing?.priorities.find(old => old.title === p.title)?.status || ''
    })),
    note: els.coachNote.value.trim(),
    message: document.getElementById('editableFeedback')?.value || ''
  };
  const saved = writeHistory([review, ...reviews.filter(item => item.id !== review.id)]);
  if (saved) {
    historyState.currentId = review.id;
    clearDraft();
  }
  showSaveNotice(saved
    ? `Saved to History for ${paddlerTitle(name)}. Text only, on this device.`
    : 'This browser could not save the review. Copy the feedback before you leave this page.', !saved);
  renderHistory();
}

function showSaveNotice(message, failed = false) {
  let notice = document.getElementById('historyNotice');
  if (!notice) {
    notice = document.createElement('p');
    notice.id = 'historyNotice';
    notice.className = 'history-notice';
    notice.setAttribute('role', 'status');
    els.resultPanel.querySelector('.result-header')?.insertAdjacentElement('afterend', notice);
  }
  notice.textContent = message;
  notice.classList.toggle('failed', failed);
}

/* ---------- unfinished review ---------- */
function clearDraft() {
  try { localStorage.removeItem(historyKeys.draft); } catch {}
  document.getElementById('historyDraft')?.remove();
}

function saveDraft() {
  if (!state.selectedCorrections.length && !state.selectedStrengths.size && !els.coachNote.value.trim()) return;
  try {
    localStorage.setItem(historyKeys.draft, JSON.stringify({
      id: historyState.currentId || 'draft', date: localDay(), name: els.paddlerName.value, camera: els.cameraAngle.value,
      depth: els.priorityDepth.value, style: document.getElementById('feedbackStyle')?.value,
      strengths: [...state.selectedStrengths], corrections: [...state.selectedCorrections], note: els.coachNote.value
    }));
  } catch {}
}

function offerDraft() {
  let draft = null;
  try { draft = cleanReview(JSON.parse(localStorage.getItem(historyKeys.draft) || 'null')); } catch {}
  if (!draft) return;
  const banner = document.createElement('section');
  banner.id = 'historyDraft';
  banner.className = 'panel history-draft review-view-section13';
  banner.innerHTML = `<p><strong>Unfinished review</strong> ${escapeHtml(paddlerTitle(draft.name))}, ${niceDay(draft.date)}</p>
    <div><button type="button" class="small-ghost-button" data-draft="restore">Continue it</button><button type="button" class="small-ghost-button" data-draft="discard">Discard</button></div>`;
  banner.querySelector('[data-draft="restore"]').addEventListener('click', () => {
    const existing = readHistory().find(item => item.id === draft.id);
    clearDraft();
    fillReview(draft);
    historyState.currentId = existing ? existing.id : null;
    saveDraft();
    els.coachReview.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  banner.querySelector('[data-draft="discard"]').addEventListener('click', clearDraft);
  document.getElementById('appNavigation13')?.insertAdjacentElement('afterend', banner);
}

/* ---------- reopening ---------- */
function fillReview(review) {
  resetSelections();
  els.paddlerName.value = review.name;
  els.priorityDepth.value = review.depth;
  if ([...els.cameraAngle.options].some(option => option.value === review.camera)) els.cameraAngle.value = review.camera;
  const style = document.getElementById('feedbackStyle');
  if (style) style.value = review.style;
  els.coachNote.value = review.note;
  review.strengths.filter(getStrengthById).forEach(id => state.selectedStrengths.add(id));
  state.selectedCorrections = review.corrections.filter(getCorrectionById);
  document.querySelectorAll('[data-option-id]').forEach(input => {
    input.checked = state.selectedStrengths.has(input.dataset.optionId) || state.selectedCorrections.includes(input.dataset.optionId);
  });
  renderPriorityBuilder();
  updateSelectionStatus();
  updateReviewCompletion();
  els.coachReview.classList.remove('hidden');
  // Adding the video afterwards should not wipe a review that was just reopened.
  historyState.keepForNextClip = !state.clipFile;
  renderPastReviews();
}

function openSavedReview(id) {
  const review = readHistory().find(item => item.id === id);
  if (!review) return;
  if (currentReviewHasWork() && historyState.currentId !== id && !window.confirm('Open this saved review? Unsaved work in the current review will be cleared.')) return;
  if (state.clipFile) {
    state.markedFrames = {};
    renderKeyFrames();
    updatePhaseButtons();
  }
  const shortlist = [...libraryPass2.shortlist];
  fillReview(review);
  if (!state.selectedCorrections.length) {
    window.alert('This review uses observations that are no longer in the tool. Its saved text is still in History.');
    return;
  }
  generateFeedback();
  applyFeedbackStyle(true);
  // Looking back at an old review should not change the practice shortlist.
  libraryPass2.shortlist = shortlist;
  syncShortlistUi13();
  const message = document.getElementById('editableFeedback');
  if (message && review.message) message.value = review.message;
  historyState.currentId = review.id;
  clearDraft();
  showSaveNotice(`Saved review from ${niceDay(review.date)}. Generating again updates this entry.`);
  switchLibraryView('review');
  els.resultPanel.scrollIntoView({ block: 'start' });
}

/* ---------- drawing ---------- */
function priorityRows(review) {
  return `<ol class="history-priorities">${review.priorities.map((p, index) => `
    <li><div><strong>${escapeHtml(p.title)}</strong><span>${escapeHtml(p.phase)} · Cue: “${escapeHtml(p.cue)}”</span></div>
      <select data-status-review="${escapeHtml(review.id)}" data-status-index="${index}" aria-label="Did this correction hold? ${escapeHtml(p.title)}">
        ${Object.entries(historyStatuses).map(([value, label]) => `<option value="${value}" ${p.status === value ? 'selected' : ''}>${label}</option>`).join('')}
      </select></li>`).join('')}</ol>`;
}

function renderHistory() {
  const box = document.getElementById('historyList');
  if (!box) return;
  const query = paddlerKey(document.getElementById('historySearch')?.value || '');
  const reviews = readHistory().sort(newestFirst);
  const groups = new Map();
  reviews.filter(review => paddlerKey(paddlerTitle(review.name)).includes(query)).forEach(review => {
    const key = paddlerKey(review.name);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(review);
  });
  box.innerHTML = groups.size ? [...groups.values()].map(group => `
    <section class="history-paddler"><h3>${escapeHtml(paddlerTitle(group[0].name))} <small>${group.length} review${group.length === 1 ? '' : 's'}</small></h3>
      ${group.map(review => `<article class="history-review">
        <div class="history-review-heading"><strong>${niceDay(review.date)}</strong>
          <div><button type="button" class="small-ghost-button" data-history-open="${escapeHtml(review.id)}">Open</button>
          <button type="button" class="small-ghost-button danger-text" data-history-delete="${escapeHtml(review.id)}">Delete</button></div></div>
        ${priorityRows(review)}
        ${review.note ? `<p class="history-note">Coach note: ${escapeHtml(review.note)}</p>` : ''}
        ${review.message ? `<details><summary>Feedback sent</summary><p class="history-message">${escapeHtml(review.message)}</p></details>` : ''}
      </article>`).join('')}
    </section>`).join('') : `<p class="library-empty13">${reviews.length ? 'No paddler matches that search.' : 'No saved reviews yet. Each review is saved here when you generate feedback.'}</p>`;
  renderPastReviews();
}

// Under the paddler's name: what was asked for last time, and whether it held.
function renderPastReviews() {
  let box = document.getElementById('historyPast');
  if (!box) {
    box = document.createElement('div');
    box.id = 'historyPast';
    box.className = 'history-past';
    document.querySelector('.review-info-grid')?.insertAdjacentElement('afterend', box);
  }
  const key = paddlerKey(els.paddlerName.value);
  const last = key && readHistory().filter(review => paddlerKey(review.name) === key && review.id !== historyState.currentId).sort(newestFirst)[0];
  box.innerHTML = last ? `<p><strong>Last review, ${niceDay(last.date)}.</strong> Did these corrections hold?</p>${priorityRows(last)}` : '';
  box.classList.toggle('hidden', !last);
}

function setPriorityStatus(id, index, status) {
  const reviews = readHistory();
  const priority = reviews.find(item => item.id === id)?.priorities[index];
  if (!priority) return;
  priority.status = status;
  if (!writeHistory(reviews)) window.alert('This browser could not save that change.');
  renderHistory();
}

function deleteReview(id) {
  if (!window.confirm('Delete this saved review? This cannot be undone.')) return;
  writeHistory(readHistory().filter(item => item.id !== id));
  if (historyState.currentId === id) historyState.currentId = null;
  renderHistory();
}

/* ---------- backup ---------- */
function backupHistory() {
  const blob = new Blob([JSON.stringify({ source: 'kdbc-stroke-review-history', version: 1, reviews: readHistory() }, null, 2)], { type: 'application/json' });
  downloadBlob14(blob, `kdbc-stroke-reviews-${localDay()}.json`);
}

async function restoreHistory(event) {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;
  const status = document.getElementById('historyStatus');
  try {
    const data = JSON.parse(await file.text());
    if (data?.source !== 'kdbc-stroke-review-history' || !Array.isArray(data.reviews)) throw new Error();
    const current = readHistory();
    const known = new Set(current.map(item => item.id));
    const added = data.reviews.map(cleanReview).filter(item => item && !known.has(item.id) && known.add(item.id));
    if (!writeHistory([...current, ...added])) throw new Error();
    status.textContent = `${added.length} review${added.length === 1 ? '' : 's'} added. Reviews already on this device were kept.`;
    renderHistory();
  } catch {
    status.textContent = 'That file could not be restored. Choose a Stroke Review history backup.';
  }
}

/* ---------- set-up ---------- */
function initializeHistory() {
  const nav = document.getElementById('appNavigation13');
  const tab = document.createElement('button');
  tab.type = 'button';
  tab.className = 'app-nav-button';
  tab.dataset.appView = 'history';
  tab.textContent = 'History';
  tab.addEventListener('click', () => { renderHistory(); switchLibraryView('history'); });
  nav.insertBefore(tab, nav.querySelector('.library-nav-actions13'));

  const view = document.createElement('section');
  view.className = 'panel library-view13 hidden';
  view.dataset.libraryView = 'history';
  view.innerHTML = `
    <div class="library-heading13">
      <div><p class="eyebrow">STROKE REVIEW</p><h2>History</h2><p>Past reviews by paddler. Mark whether each correction held before you add a new one. Only text is saved, and only in this browser. Videos and images are never saved.</p></div>
      <label class="library-search13"><span>Find a paddler</span><input id="historySearch" type="search" /></label>
    </div>
    <div class="history-tools"><button type="button" class="small-ghost-button" id="historyBackup">Save backup file</button>
      <label class="small-ghost-button">Restore backup<input id="historyRestore" type="file" accept="application/json,.json" /></label>
      <span id="historyStatus" role="status">The backup file contains paddler names. Store it somewhere private.</span></div>
    <div id="historyList"></div>`;
  document.getElementById('libraryShell13').prepend(view);

  document.getElementById('historySearch').addEventListener('input', renderHistory);
  document.getElementById('historyBackup').addEventListener('click', backupHistory);
  document.getElementById('historyRestore').addEventListener('change', restoreHistory);
  document.addEventListener('click', event => {
    const open = event.target.closest?.('[data-history-open]');
    const remove = event.target.closest?.('[data-history-delete]');
    if (open) openSavedReview(open.dataset.historyOpen);
    if (remove) deleteReview(remove.dataset.historyDelete);
  });
  document.addEventListener('change', event => {
    const select = event.target.closest?.('[data-status-review]');
    if (select) setPriorityStatus(select.dataset.statusReview, Number(select.dataset.statusIndex), select.value);
  });

  els.generateButton.addEventListener('click', saveCurrentReview);
  document.getElementById('editableFeedback')?.addEventListener('change', saveCurrentReview);
  document.getElementById('regenerateTextButton')?.addEventListener('click', saveCurrentReview);
  els.resetSelectionsButton.addEventListener('click', () => { historyState.currentId = null; clearDraft(); });
  els.coachReview.addEventListener('change', event => { if (!event.target.closest('.history-past')) saveDraft(); });
  els.priorityBuilderList.addEventListener('click', saveDraft);
  els.coachNote.addEventListener('input', saveDraft);
  els.paddlerName.addEventListener('input', renderPastReviews);
  window.addEventListener('storage', event => { if (event.key === historyKeys.reviews) renderHistory(); });

  const clearBeforeHistory = clearReviewForNewClip;
  clearReviewForNewClip = function clearUnlessReopened() {
    if (historyState.keepForNextClip) {
      historyState.keepForNextClip = false;
      updatePhaseButtons();
      updateReviewCompletion();
      return;
    }
    historyState.currentId = null;
    clearBeforeHistory();
    clearDraft();
    renderPastReviews();
  };

  renderHistory();
  offerDraft();
}

initializeHistory();
