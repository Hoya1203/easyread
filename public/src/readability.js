// On-device difficulty scoring.
// A logistic-regression classifier (public/src/model.js, trained by tools/train_model.py)
// returns the probability that a sentence uses official, hard-to-read wording.

import { MODEL } from './model.js';
import { extractFeatures, fleschKincaid, FEATURES, FEATURE_IDS } from './features.js';
import { findGlossary } from './glossary.js';
import { splitSentences, detectLanguage, countWords, countEojeol } from './sentences.js';

export const BANDS = [
  { key: 'easy', label: 'Plain', min: 0, max: 25, hint: 'Reads like everyday language.' },
  { key: 'moderate', label: 'Mostly clear', min: 25, max: 50, hint: 'Understandable, but a few hard spots.' },
  { key: 'hard', label: 'Hard', min: 50, max: 75, hint: 'Official wording gets in the way.' },
  { key: 'very-hard', label: 'Very hard', min: 75, max: 101, hint: 'Most readers would struggle.' },
];

export function bandFor(score) {
  const s = Number(score);
  for (const b of BANDS) if (s < b.max) return b;
  return BANDS[BANDS.length - 1];
}

export function sigmoid(z) {
  return 1 / (1 + Math.exp(-Math.max(-40, Math.min(40, z))));
}

/** Score one sentence. */
export function scoreSentence(sentence, lang) {
  const language = lang === 'ko' ? 'ko' : 'en';
  const features = extractFeatures(sentence, language);
  const { mean, std } = MODEL.scaler;
  const z = features.values.map((v, i) => (v - mean[i]) / std[i]);
  const contrib = z.map((v, i) => v * MODEL.weights[i]);
  const logit = MODEL.bias + contrib.reduce((a, b) => a + b, 0);
  const p = sigmoid(logit);
  const score = Math.round(p * 1000) / 10;
  const terms = findGlossary(sentence, language);
  return {
    sentence,
    lang: language,
    score,
    p,
    logit,
    raw: features.values,
    z,
    contrib,
    counts: features.counts,
    tokens: features.tokens,
    terms,
    band: bandFor(score),
    fk: language === 'en' ? fleschKincaid(sentence) : null,
  };
}

/** Explain the top contributing features for one sentence (sorted by |contribution|). */
export function topContributions(scored, k = 3) {
  return FEATURES.map((f, i) => ({ id: f.id, label: f.label, short: f.short, value: scored.raw[i], z: scored.z[i], points: scored.contrib[i] }))
    .sort((a, b) => Math.abs(b.points) - Math.abs(a.points))
    .slice(0, k);
}

/** Analyze a whole document. */
export function analyzeDocument(text, langOverride) {
  const raw = String(text || '');
  const lang = langOverride || detectLanguage(raw);
  const sentences = splitSentences(raw, lang).map((s) => scoreSentence(s, lang));
  const totalTokens = sentences.reduce((a, s) => a + Math.max(1, s.tokens), 0);
  const weighted = sentences.reduce((a, s) => a + s.score * Math.max(1, s.tokens), 0);
  const score = sentences.length ? Math.round((weighted / totalTokens) * 10) / 10 : 0;
  const hardCount = sentences.filter((s) => s.score >= 50).length;
  const count = (key) => sentences.filter((s) => s.band.key === key).length;

  let words = 0;
  let readMinutes;
  if (lang === 'en') {
    words = countWords(raw);
    readMinutes = words / 200;
  } else {
    words = countEojeol(raw);
    readMinutes = (raw.match(/[\uAC00-\uD7A3]/g) || []).length / 450;
  }
  const fkGrade = lang === 'en' && sentences.length ? fleschKincaid(raw) : null;
  const hardTokenShare = totalTokens ? sentences.filter((s) => s.score >= 50).reduce((a, s) => a + Math.max(1, s.tokens), 0) / totalTokens : 0;

  return {
    lang,
    text: raw,
    sentences,
    score,
    band: bandFor(score),
    sentenceCount: sentences.length,
    hardCount,
    hardShare: sentences.length ? hardCount / sentences.length : 0,
    hardTokenShare: Math.round(hardTokenShare * 100) / 100,
    words,
    readingMinutes: Math.max(0.25, Math.round(readMinutes * 10) / 10),
    fkGrade,
    distribution: { easy: count('easy'), moderate: count('moderate'), hard: count('hard'), 'very-hard': count('very-hard') },
    termsFound: sentences.reduce((a, s) => a + s.terms.length, 0),
    model: { version: MODEL.version, features: FEATURE_IDS },
  };
}
