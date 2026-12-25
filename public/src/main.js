// EasyRead app controller: wires the on-device engine to the page.
import { SAMPLES, sampleById } from './samples.js';
import { analyzeDocument, topContributions } from './readability.js';
import { rewriteSentence } from './rewriter.js';
import { diffWords, tokenize } from './diff.js';
import { FEATURES, FEATURE_IDS } from './features.js';
import { MODEL } from './model.js';

const $ = (id) => document.getElementById(id);

const els = {
  input: $('doc-input'),
  sampleChips: $('sample-chips'),
  langSelect: $('lang-select'),
  clearBtn: $('clear-btn'),
  analyzeBtn: $('analyze-btn'),
  summary: $('summary'),
  list: $('sentence-list'),
  empty: $('empty-state'),
  plainBtn: $('plain-btn'),
  copyBtn: $('copy-btn'),
  downloadBtn: $('download-btn'),
  plainPanel: $('plain-panel'),
  translationBar: $('translation-bar'),
  translationToggle: $('translation-toggle'),
  tooltip: $('tooltip'),
  toast: $('toast'),
  howStats: $('how-stats'),
};

const SAMPLE_CHIPS = {
  'en-notice': ['Heating assistance notice', 'EN · city notice'],
  'en-privacy': ['Privacy policy', 'EN · privacy'],
  'ko-notice': ['난방비 지원 안내문', 'KO · 주민센터'],
  'ko-insurance': ['실손보험 약관', 'KO · 보험'],
};

const state = {
  doc: null,
  rewrites: [],
  after: null,
  sampleId: null,
  langOverride: 'auto',
  showPlainDoc: false,
  showTranslations: false,
  terms: [], // flat list of term objects for tooltip lookup
  ttsSpeaking: false,
  ttsIdx: null,
};

const STORAGE_KEY = 'easyread:doc';
const AMBER_BEFORE = new Set([',', '.', ';', ':', '!', '?', ')', ']', '%', '\u201d', '\u2019']);
const NO_SPACE_AFTER = new Set(['(', '[']);

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => els.toast.classList.remove('show'), 1900);
}

// ───────────── TTS ─────────────

const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';

function pickVoice(lang) {
  try {
    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    const want = lang === 'ko' ? 'ko' : 'en';
    return voices.find((v) => (v.lang || '').toLowerCase().startsWith(want)) || null;
  } catch {
    return null;
  }
}

function stopSpeaking() {
  if (ttsSupported) {
    try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
  }
  state.ttsSpeaking = false;
  state.ttsIdx = null;
  document.querySelectorAll('.sentence.speaking').forEach((el) => el.classList.remove('speaking'));
  const rb = $('read-all-btn');
  if (rb) rb.textContent = '▶ Read the plain version';
  const ro = $('read-orig-btn');
  if (ro) ro.textContent = '▶ Read the original';
}

function speak(text, lang, onStart, onEnd, idx = null) {
  if (!ttsSupported) { showToast('This browser has no speech engine.'); return false; }
  stopSpeaking();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === 'ko' ? 'ko-KR' : 'en-US';
  u.rate = 0.98;
  const v = pickVoice(lang);
  if (v) u.voice = v;
  u.onstart = () => { if (onStart) onStart(); };
  u.onend = () => { state.ttsSpeaking = false; state.ttsIdx = null; if (onEnd) onEnd(); };
  u.onerror = () => { state.ttsSpeaking = false; state.ttsIdx = null; if (onEnd) onEnd(); };
  state.ttsSpeaking = true;
  state.ttsIdx = idx;
  try { window.speechSynthesis.speak(u); } catch { state.ttsSpeaking = false; }
  return true;
}

// ───────────── sample chips ─────────────

function renderSampleChips() {
  els.sampleChips.innerHTML = SAMPLES.map((s) => {
    const [label, sub] = SAMPLE_CHIPS[s.id] || [s.title, s.tag];
    return `<button type="button" class="sample-chip" data-sample="${s.id}" aria-pressed="false">${esc(label)}<small>${esc(sub)}</small></button>`;
  }).join('');
}

function setSample(id) {
  const s = sampleById(id);
  if (!s) return;
  stopSpeaking();
  els.input.value = s.text;
  els.langSelect.value = 'auto';
  state.langOverride = 'auto';
  state.showTranslations = false;
  if (els.translationToggle) els.translationToggle.checked = false;
  analyze();
}

// ───────────── diff rendering ─────────────

function diffToHtml(a, b, lang) {
  const ops = diffWords(a, b, lang);
  const parts = [];
  for (const op of ops) for (const tok of tokenize(op.text)) parts.push({ op: op.op, tok });
  let html = '';
  parts.forEach((p, i) => {
    if (i > 0) {
      const prev = parts[i - 1].tok;
      const noSpace = AMBER_BEFORE.has(p.tok[0]) || NO_SPACE_AFTER.has(prev[prev.length - 1]);
      if (!noSpace) html += ' ';
    }
    const cls = p.op === 'same' ? 'same' : p.op === 'ins' ? 'ins' : 'del';
    html += `<span class="${cls}">${esc(p.tok)}</span>`;
  });
  return html;
}

// ───────────── summary ─────────────

function renderSummary() {
  const doc = state.doc;
  if (!doc) {
    els.summary.hidden = true;
    els.summary.innerHTML = '';
    return;
  }
  const isKo = doc.lang === 'ko';
  const band = doc.band;
  const afterScore = state.after ? state.after.score : null;
  const afterBand = state.after ? state.after.band : null;
  const segments = [
    ['easy', 25],
    ['moderate', 25],
    ['hard', 25],
    ['very-hard', 26],
  ];
  const markerLeft = Math.max(0, Math.min(100, doc.score));
  const gradeLine = doc.fkGrade !== null
    ? `<div class="stat"><b>${doc.fkGrade.toFixed(1)}</b><span>Flesch–Kincaid grade · aim ≤ 8</span></div>`
    : `<div class="stat"><b>${doc.readingMinutes}</b><span>min to read aloud</span></div>`;
  const wordsStat = isKo
    ? `<div class="stat"><b>${doc.words}</b><span>eojeol (word chunks)</span></div>`
    : `<div class="stat"><b>${doc.words}</b><span>words</span></div>`;

  els.summary.hidden = false;
  els.summary.innerHTML = `
    <div class="score-row">
      <div class="score-big" id="doc-score">${doc.score.toFixed(1)}</div>
      <div class="score-meta">
        <span class="band-badge" data-band="${band.key}" id="doc-band">${band.label}</span>
        <div class="score-caption">${esc(band.hint)}</div>
      </div>
    </div>
    <div class="ruler" role="img" aria-label="Difficulty score ${doc.score.toFixed(1)} out of 100, ${band.label}">
      ${segments.map(([k, w]) => `<span class="ruler-seg ${k}" style="width:${w}%"></span>`).join('')}
      <span class="ruler-marker" id="ruler-marker" style="left:${markerLeft}%"></span>
    </div>
    <div class="ruler-labels" aria-hidden="true">
      <span style="width:25%">Plain</span><span style="width:25%">Mostly clear</span><span style="width:25%">Hard</span><span style="width:26%">Very hard</span>
    </div>
    <div class="stat-grid">
      <div class="stat"><b>${doc.hardCount} of ${doc.sentenceCount}</b><span>sentences rated hard</span></div>
      ${wordsStat}
      <div class="stat"><b>${doc.termsFound}</b><span>difficult terms found</span></div>
      ${gradeLine}
    </div>
    ${afterScore !== null ? `
    <div class="after-box" id="after-box">
      With EasyRead's suggestions: <b>${doc.score.toFixed(1)}</b><span class="arrow">→</span><b>${afterScore.toFixed(1)}</b>
      <span class="band-badge" data-band="${afterBand.key}" style="vertical-align:2px">${afterBand.label}</span>
    </div>` : ''}
    <div class="summary-actions">
      <button type="button" class="btn btn-accent" id="read-all-btn" ${ttsSupported ? '' : 'disabled title="This browser has no speech engine"'}>▶ Read the plain version</button>
      <button type="button" class="btn" id="read-orig-btn" ${ttsSupported ? '' : 'disabled'}>▶ Read the original</button>
    </div>
    <p class="note">Difficulty score = the model's estimated chance (0–100) that a sentence uses hard official wording, averaged by sentence length. Language detected: ${isKo ? '한국어' : 'English'}.</p>
  `;

  const readAll = $('read-all-btn');
  const readOrig = $('read-orig-btn');
  if (readAll) readAll.addEventListener('click', () => {
    if (state.ttsSpeaking && state.ttsIdx === 'all') { stopSpeaking(); return; }
    const text = state.after && state.after.text ? plainDocText() : doc.text;
    const ok = speak(text, doc.lang, () => { readAll.textContent = '■ Stop'; }, () => { readAll.textContent = '▶ Read the plain version'; }, 'all');
    if (!ok) readAll.textContent = '▶ Read the plain version';
  });
  if (readOrig) readOrig.addEventListener('click', () => {
    if (state.ttsSpeaking && state.ttsIdx === 'orig') { stopSpeaking(); return; }
    const ok = speak(doc.sentences.map((s) => s.sentence).join(' '), doc.lang, () => { readOrig.textContent = '■ Stop'; }, () => { readOrig.textContent = '▶ Read the original'; }, 'orig');
    if (!ok) readOrig.textContent = '▶ Read the original';
  });
}

// ───────────── sentence cards ─────────────

function chipsFor(sc) {
  const chips = [];
  const unit = sc.lang === 'ko' ? 'eojeol' : 'words';
  chips.push(`${sc.tokens} ${unit}`);
  if (sc.counts.jargon > 0) chips.push(`${sc.counts.jargon} difficult term${sc.counts.jargon > 1 ? 's' : ''}`);
  if (sc.counts.passive > 0) chips.push(`passive ×${sc.counts.passive}`);
  if (sc.counts.nominal > 0) chips.push(`noun-heavy ×${sc.counts.nominal}`);
  if (sc.counts.clause > 0) chips.push(`complex clause ×${sc.counts.clause}`);
  if (sc.counts.negation > 0) chips.push(`negation ×${sc.counts.negation}`);
  if (sc.counts.number > 0) chips.push(`numbers ×${sc.counts.number}`);
  return chips;
}

function sentenceTextHtml(sentence, terms, baseIdx) {
  let html = '';
  let pos = 0;
  terms.forEach((t, k) => {
    html += esc(sentence.slice(pos, t.start));
    html += `<button type="button" class="term" data-term="${baseIdx + k}" aria-label="Explain: ${esc(t.term)}">${esc(sentence.slice(t.start, t.end))}</button>`;
    pos = t.end;
  });
  html += esc(sentence.slice(pos));
  return html;
}

function contribHtml(sc) {
  const all = FEATURES.map((f, i) => ({ label: f.label, points: sc.contrib[i], raw: sc.raw[i], z: sc.z[i], desc: f.desc }))
    .sort((a, b) => Math.abs(b.points) - Math.abs(a.points));
  const maxAbs = Math.max(0.001, ...all.map((c) => Math.abs(c.points)));
  const rows = all.map((c) => {
    const w = Math.round((Math.abs(c.points) / maxAbs) * 50);
    const pos = c.points >= 0;
    return `<div class="contrib-row" title="${esc(c.desc)}">
      <span class="c-label">${esc(c.label)}</span>
      <span class="c-track"><span class="c-zero"></span><span class="c-bar ${pos ? 'pos' : 'neg'}" style="${pos ? `left:50%;width:${w}%` : `right:50%;width:${w}%`}"></span></span>
      <span class="c-val">${c.points >= 0 ? '+' : ''}${c.points.toFixed(2)}</span>
    </div>`;
  }).join('');
  const total = sc.logit;
  return `${rows}
    <div class="contrib-row total" title="Bias plus every feature contribution gives the log-odds of 'hard'.">
      <span class="c-label">Model total (logit)</span>
      <span class="c-track"><span class="c-zero"></span></span>
      <span class="c-val">${total >= 0 ? '+' : ''}${total.toFixed(2)}</span>
    </div>
    <div class="contrib-row total">
      <span class="c-label">→ probability</span>
      <span class="c-track"></span>
      <span class="c-val">${(sc.p * 100).toFixed(1)}%</span>
    </div>`;
}

function renderSentences() {
  const doc = state.doc;
  if (!doc) {
    els.list.innerHTML = '';
    return;
  }
  const sample = state.sampleId ? sampleById(state.sampleId) : null;
  const showTr = Boolean(sample && sample.translations && state.showTranslations);
  state.terms = [];
  let baseIdx = 0;
  const frag = document.createDocumentFragment();

  doc.sentences.forEach((sc, i) => {
    const rw = state.rewrites[i];
    const li = document.createElement('li');
    li.className = 'sentence';
    li.dataset.band = sc.band.key;
    li.dataset.idx = String(i);
    const termsHtml = sentenceTextHtml(sc.sentence, sc.terms, baseIdx);
    baseIdx += sc.terms.length;
    state.terms.push(...sc.terms);

    const chips = chipsFor(sc).map((c) => `<span class="chip">${esc(c)}</span>`).join('');
    const translation = showTr && sample.translations[i]
      ? `<p class="s-translation"><b>EN</b>${esc(sample.translations[i])}</p>` : '';
    const editsHtml = rw.edits.length
      ? `<ul class="edits">${rw.edits.map((e) => `<li><b>${esc(e.from)}</b><span class="x">→</span>${e.to ? esc(e.to) : '(remove)'}${e.count > 1 ? ` ×${e.count}` : ''}</li>`).join('')}</ul>`
      : '';
    const noEdit = !rw.edits.length && !rw.split
      ? `<p class="no-edit">No dictionary rule applies here — this sentence is long or complex, so it needs a human rewrite.</p>` : '';
    const headBits = [];
    if (rw.edits.length) headBits.push(`${rw.edits.reduce((a, e) => a + e.count, 0)} rule${rw.edits.reduce((a, e) => a + e.count, 0) > 1 ? 's' : ''} applied`);
    if (rw.split) headBits.push(`split into ${rw.parts.length} sentences`);
    const whyLabel = `Why ${sc.score.toFixed(1)}?`;

    li.innerHTML = `
      <div class="s-head">
        <span class="s-idx">${String(i + 1).padStart(2, '0')}</span>
        <span class="score-pill" data-band="${sc.band.key}">${sc.score.toFixed(1)} · ${sc.band.label}</span>
        <button type="button" class="s-play" data-idx="${i}" title="Read this sentence's plain version aloud" aria-label="Read sentence ${i + 1} aloud" ${ttsSupported ? '' : 'disabled'}>▶</button>
      </div>
      <p class="s-text">${termsHtml}</p>
      ${translation}
      <div class="chips">${chips}</div>
      <div class="s-plain">
        <div class="s-plain-head">Plain version <span class="rule-count">${esc(headBits.join(' · '))}</span></div>
        <p class="s-plain-text">${diffToHtml(sc.sentence, rw.plain, doc.lang)}</p>
        ${editsHtml}
        ${noEdit}
      </div>
      <details class="why">
        <summary>${whyLabel}</summary>
        <div class="contrib">${contribHtml(sc)}</div>
      </details>
    `;
    frag.appendChild(li);
  });

  els.list.innerHTML = '';
  els.list.appendChild(frag);
}

// ───────────── plain document ─────────────

function plainDocText() {
  return state.rewrites.map((r) => r.plain).join(' ');
}

function renderPlainPanel() {
  const doc = state.doc;
  if (!doc || !state.showPlainDoc) {
    els.plainPanel.hidden = true;
    els.plainPanel.innerHTML = '';
    return;
  }
  const after = state.after;
  els.plainPanel.hidden = false;
  els.plainPanel.innerHTML = `<h3>Plain version — the whole document</h3>
    <p id="plain-doc-text">${esc(plainDocText())}</p>
    <div class="after-line">Estimated difficulty after suggestions: ${doc.score.toFixed(1)} → ${after ? after.score.toFixed(1) + ' (' + after.band.label + ')' : '—'}</div>`;
}

// ───────────── analyze ─────────────

let debounceTimer = null;

function analyze() {
  const text = els.input.value.replace(/\r\n?/g, '\n').trim();
  stopSpeaking();
  try { localStorage.setItem(STORAGE_KEY, els.input.value); } catch { /* ignore */ }

  if (!text) {
    state.doc = null;
    state.rewrites = [];
    state.after = null;
    state.sampleId = null;
    els.summary.hidden = true;
    els.list.innerHTML = '';
    els.empty.hidden = false;
    els.plainPanel.hidden = true;
    els.translationBar.hidden = true;
    els.plainBtn.disabled = true;
    els.copyBtn.disabled = true;
    els.downloadBtn.disabled = true;
    return;
  }
  els.empty.hidden = true;
  els.plainBtn.disabled = false;
  els.copyBtn.disabled = false;
  els.downloadBtn.disabled = false;

  const sample = SAMPLES.find((s) => s.text.trim() === text) || null;
  state.sampleId = sample ? sample.id : null;
  els.translationBar.hidden = !(sample && sample.translations);

  const langOverride = state.langOverride === 'auto' ? undefined : state.langOverride;
  const doc = analyzeDocument(text, langOverride);
  state.doc = doc;
  state.rewrites = doc.sentences.map((sc) => rewriteSentence(sc.sentence, doc.lang));
  const plainText = state.rewrites.map((r) => r.plain).join(' ');
  state.after = plainText ? analyzeDocument(plainText, doc.lang) : null;

  document.querySelectorAll('.sample-chip').forEach((b) => {
    b.setAttribute('aria-pressed', b.dataset.sample === state.sampleId ? 'true' : 'false');
  });

  renderSummary();
  renderSentences();
  renderPlainPanel();
}

function scheduleAnalyze() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(analyze, 300);
}

// ───────────── tooltip ─────────────

function openTooltip(btn) {
  const t = state.terms[Number(btn.dataset.term)];
  if (!t) return;
  const plain = t.plain ? `<span class="t-plain">→ ${esc(t.plain)}</span>` : '';
  els.tooltip.innerHTML = `
    <div class="t-term">${esc(t.term)}</div>
    <div>${plain}</div>
    <p class="t-why">${esc(t.why)}</p>
    ${t.whyKo ? `<p class="t-why-ko">${esc(t.whyKo)}</p>` : ''}
    <p class="t-hint">Tap anywhere to close</p>`;
  els.tooltip.hidden = false;
  const rect = btn.getBoundingClientRect();
  const tw = Math.min(320, window.innerWidth - 24);
  let left = rect.left + window.scrollX;
  if (left + tw > window.innerWidth - 12) left = window.innerWidth - tw - 12;
  if (left < 12) left = 12;
  let top = rect.bottom + window.scrollY + 8;
  els.tooltip.style.left = `${left}px`;
  els.tooltip.style.top = `${top}px`;
  els.tooltip.dataset.open = '1';
}

function closeTooltip() {
  els.tooltip.hidden = true;
  els.tooltip.dataset.open = '';
}

// ───────────── copy / download ─────────────

async function copyPlain() {
  const text = plainDocText();
  if (!text) return;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      throw new Error('no clipboard');
    }
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch { /* ignore */ }
    ta.remove();
  }
  showToast('Plain version copied to clipboard');
}

function downloadPlain() {
  const text = plainDocText();
  if (!text) return;
  const blob = new Blob([text + '\n'], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'easyread-plain.txt';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Downloaded easyread-plain.txt');
}

// ───────────── stats on the page ─────────────

function fillHowStats() {
  if (!els.howStats) return;
  const m = MODEL.metrics;
  const cv = m.cv5;
  const pw = m.cv5_pairwise;
  const probe = m.probe;
  els.howStats.innerHTML = `
    <span><b>${MODEL.trainedOn.sentences}</b> labelled sentences (${MODEL.trainedOn.en} EN + ${MODEL.trainedOn.ko} KO)</span>
    <span><b>${(cv.accuracy * 100).toFixed(1)}%</b> 5-fold cross-validation accuracy</span>
    <span><b>${cv.auc.toFixed(3)}</b> ROC-AUC</span>
    <span><b>${pw.correct}/${pw.pairs}</b> hard-vs-plain pairs ordered correctly</span>
    ${probe ? `<span><b>${probe.tp + probe.tn}/${probe.n}</b> held-out probe sentences</span>` : ''}
  `;
}

// ───────────── events ─────────────

function bind() {
  els.sampleChips.addEventListener('click', (e) => {
    const b = e.target.closest('.sample-chip');
    if (b) setSample(b.dataset.sample);
  });
  els.input.addEventListener('input', scheduleAnalyze);
  els.analyzeBtn.addEventListener('click', () => { clearTimeout(debounceTimer); analyze(); });
  els.langSelect.addEventListener('change', () => { state.langOverride = els.langSelect.value; analyze(); });
  els.clearBtn.addEventListener('click', () => {
    els.input.value = '';
    state.showPlainDoc = false;
    state.showTranslations = false;
    els.plainBtn.setAttribute('aria-pressed', 'false');
    if (els.translationToggle) els.translationToggle.checked = false;
    analyze();
    els.input.focus();
  });
  els.plainBtn.addEventListener('click', () => {
    state.showPlainDoc = !state.showPlainDoc;
    els.plainBtn.setAttribute('aria-pressed', String(state.showPlainDoc));
    renderPlainPanel();
    if (state.showPlainDoc) els.plainPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  els.copyBtn.addEventListener('click', copyPlain);
  els.downloadBtn.addEventListener('click', downloadPlain);

  els.list.addEventListener('click', (e) => {
    const term = e.target.closest('.term');
    if (term) { openTooltip(term); return; }
    const play = e.target.closest('.s-play');
    if (play) {
      const i = Number(play.dataset.idx);
      if (state.ttsSpeaking && state.ttsIdx === i) { stopSpeaking(); return; }
      const rw = state.rewrites[i];
      const sc = state.doc.sentences[i];
      const li = play.closest('.sentence');
      const text = rw && rw.plain ? rw.plain : sc.sentence;
      speak(text, state.doc.lang, () => { li.classList.add('speaking'); }, () => { li.classList.remove('speaking'); }, i);
      return;
    }
    const summary = e.target.closest('details.why summary');
    if (summary) return; // native toggle
    closeTooltip();
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.term') && !e.target.closest('#tooltip')) closeTooltip();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeTooltip(); stopSpeaking(); }
  });

  if (els.translationToggle) {
    els.translationToggle.addEventListener('change', () => {
      state.showTranslations = els.translationToggle.checked;
      renderSentences();
    });
  }
  window.addEventListener('beforeunload', stopSpeaking);
}

function init() {
  renderSampleChips();
  bind();
  fillHowStats();
  let saved = '';
  try { saved = localStorage.getItem(STORAGE_KEY) || ''; } catch { /* ignore */ }
  if (saved.trim()) {
    els.input.value = saved;
  } else {
    const first = SAMPLES[0];
    els.input.value = first.text;
    els.translationToggle.checked = false;
  }
  analyze();
}

init();
