// Feature extraction for the bilingual difficulty model.
// Everything here is deterministic and runs in the browser (and in Node for training).

import { findGlossary } from './glossary.js';
import { countEojeol, countWords } from './sentences.js';

export const FEATURES = [
  { id: 'length', label: 'Long sentence', short: 'long', desc: 'Sentence length, per 10 words (English) or per 10 eojeol (Korean).' },
  { id: 'longWord', label: 'Long words', short: 'long words', desc: 'Share of heavy words: 3+ syllables (English) or 5+ characters per eojeol (Korean).' },
  { id: 'jargon', label: 'Legal / official wording', short: 'difficult terms', desc: 'Terms matched in the plain-language glossary, per 100 words.' },
  { id: 'passive', label: 'Passive voice', short: 'passive', desc: 'Passive constructions per 100 words.' },
  { id: 'nominal', label: 'Noun-heavy wording', short: 'noun-heavy', desc: 'Nominalisations (-tion, -ment, -ance, -됨/함) per 100 words.' },
  { id: 'clause', label: 'Complex clauses', short: 'complex clauses', desc: 'Relative clauses, subordinators and complex connectives per 100 words.' },
  { id: 'negation', label: 'Negation', short: 'negation', desc: 'Negation markers per 100 words.' },
  { id: 'number', label: 'Numbers & units', short: 'numbers', desc: 'Numbers, amounts and units per 100 words.' },
];

export const FEATURE_IDS = FEATURES.map((f) => f.id);
const RATE_CAP = 40;

/** Heuristic English syllable counter (vowel groups, silent e, -le endings). */
export function syllables(word) {
  let w = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const m = w.match(/[aeiouy]{1,2}/g);
  return m ? m.length : 1;
}

const EN_WORD = /[A-Za-z]+(?:['\u2019-][A-Za-z]+)*/g;

const EN_PASSIVE = /\b(?:is|are|was|were|be|been|being|am|get|gets|got)\s+(?:(?:not|never|also|hereby|thereby|then|only|will be|may be|must be)\s+)*(?:[a-z]+ly\s+)?(?:[a-z]{3,}ed|shown|given|made|held|sent|taken|known|written|paid|kept|found|told|sold|done|built|brought|chosen|left|put|set|read|run|seen)\b/gi;
const EN_NOMINAL = /\b[a-z]{4,}(?:tion|sion|ment|ity|ness|ization|isation|ship)s?\b/gi;
const EN_CLAUSE = /\b(?:which|whom|whose|whereby|whereas|notwithstanding|although|though|unless|whether|regardless|that)\b|;/gi;
const EN_NEGATION = /(?:n['\u2019]t\b)|\b(?:not|never|no|none|nothing|cannot|without|unless|nor|neither)\b/gi;
const EN_NUMBER = /\d[\d,]*(?:\.\d+)?%?/g;

const KO_PASSIVE = /되어|되며|됩니다|되는|되지|됩|됨|된(?=[\s가-힣]|$)|될|됐|지게|받습니다|받았|당하/g;
const KO_NOMINAL = /(?:함|됨|음|임)(?=[\s.,]|$)|에 대한|의 경우|으로서|에 있어|에 따라/g;
const KO_CLAUSE = /에 따라|에 의하여|에 의거|함으로써|하고자|함에 있어|하는 경우|한 경우|인 경우|로 인하여|으로 인하여|이므로|므로|며,|며\s|아울러|다만,?|또한,?| 및 /g;
const KO_NEGATION = /않|없|못|아니|말아|불가|불허|아닌/g;
const KO_NUMBER = /\d[\d,]*(?:\.\d+)?%?/g;

function countMatches(text, re) {
  const m = String(text).match(re);
  return m ? m.length : 0;
}

const cap = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * Extract the 8 raw features of one sentence.
 * @returns {{values:number[], counts:object, tokens:number, lang:string}}
 */
export function extractFeatures(sentence, lang) {
  const text = String(sentence || '').trim();
  const language = lang === 'ko' ? 'ko' : 'en';
  // For English, capitalised words mid-sentence are usually proper names
  // ("Winter Heating Assistance Program"), not generic wording to simplify.
  const glossary = findGlossary(text, language).filter(
    (t) => !(language === 'en' && t.start > 0 && /^[A-Z]/.test(t.matched))
  );
  const jargonCount = glossary.length;

  if (language === 'en') {
    const words = text.match(EN_WORD) || [];
    const n = words.length || 1;
    const longWords = words.filter((w) => syllables(w) >= 3).length;
    const counts = {
      tokens: words.length,
      syllables: words.reduce((a, w) => a + syllables(w), 0),
      jargon: jargonCount,
      passive: countMatches(text, EN_PASSIVE),
      nominal: countMatches(text, EN_NOMINAL),
      clause: countMatches(text, EN_CLAUSE),
      negation: countMatches(text, EN_NEGATION),
      number: countMatches(text, EN_NUMBER),
    };
    const per100 = (c) => cap((c / n) * 100, 0, RATE_CAP);
    return {
      lang: 'en',
      tokens: words.length,
      counts,
      values: [
        cap(countWords(text) / 10, 0, 6),
        cap(longWords / n, 0, 1),
        per100(counts.jargon),
        per100(counts.passive),
        per100(counts.nominal),
        per100(counts.clause),
        per100(counts.negation),
        per100(counts.number),
      ],
    };
  }

  // Korean
  const eojeol = text.split(/\s+/).filter((t) => /[\uAC00-\uD7A3A-Za-z0-9]/.test(t));
  const n = eojeol.length || 1;
  const long = eojeol.filter((t) => t.replace(/[^\uAC00-\uD7A3A-Za-z0-9]/g, '').length >= 5).length;
  const counts = {
    tokens: eojeol.length,
    syllables: (text.match(/[\uAC00-\uD7A3]/g) || []).length,
    jargon: jargonCount,
    passive: countMatches(text, KO_PASSIVE),
    nominal: countMatches(text, KO_NOMINAL),
    clause: countMatches(text, KO_CLAUSE),
    negation: countMatches(text, KO_NEGATION),
    number: countMatches(text, KO_NUMBER),
  };
  const per100 = (c) => cap((c / n) * 100, 0, RATE_CAP);
  return {
    lang: 'ko',
    tokens: eojeol.length,
    counts,
    values: [
      cap(countEojeol(text) / 10, 0, 6),
      cap(long / n, 0, 1),
      per100(counts.jargon),
      per100(counts.passive),
      per100(counts.nominal),
      per100(counts.clause),
      per100(counts.negation),
      per100(counts.number),
    ],
  };
}

/** Flesch–Kincaid grade level for English text (0 if no words). */
export function fleschKincaid(text) {
  const words = String(text).match(EN_WORD) || [];
  if (!words.length) return null;
  const sentences = Math.max(1, (String(text).match(/[.!?]+(?:\s|$)/g) || []).length || 1);
  const syl = words.reduce((a, w) => a + syllables(w), 0);
  const grade = 0.39 * (words.length / sentences) + 11.8 * (syl / words.length) - 15.59;
  return Math.max(0, Math.round(grade * 10) / 10);
}
