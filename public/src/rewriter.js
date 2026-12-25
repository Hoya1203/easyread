// Rule-based plain-language rewriter.
// Applies the glossary rules in order, then splits over-long sentences where it is safe to do so.
// It is deliberately conservative: every change is one of the dictionary rules, and the UI tells
// the reader that suggestions are automated and should be reviewed.

import { GLOSSARY } from './glossary.js';
import { countEojeol, countWords } from './sentences.js';

function freshRegex(entry) {
  const p = entry.pattern;
  if (p instanceof RegExp) return new RegExp(p.source, p.flags.includes('g') ? p.flags : p.flags + 'g');
  return null;
}

function matchCase(matched, replacement) {
  if (!replacement) return replacement;
  if (/^[A-Z]/.test(matched) && /^[a-z]/.test(replacement)) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

function applyRules(text, lang) {
  const entries = GLOSSARY[lang] || GLOSSARY.en;
  let out = text;
  const edits = [];
  for (const entry of entries) {
    if (entry.noRule || entry.skip || entry.to === undefined) continue;
    const re = freshRegex(entry);
    if (!re) continue;
    let count = 0;
    let sample = null;
    out = out.replace(re, (m, ...args) => {
      const offset = typeof args[args.length - 2] === 'number' ? args[args.length - 2] : 0;
      // Leave capitalised words alone mid-sentence: they are usually part of a name
      // ("Winter Heating Assistance Program") rather than generic wording.
      if (lang === 'en' && offset > 0 && /^[A-Z]/.test(m)) return m;
      const repl = typeof entry.to === 'function' ? entry.to(m) : entry.to;
      const final = matchCase(m, repl);
      count++;
      if (!sample) sample = { from: m, to: final };
      return final;
    });
    if (count > 0) edits.push({ id: entry.id, from: sample.from, to: sample.to, count });
  }
  return { text: out, edits };
}

function tidyEn(s) {
  let t = s
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:])/g, '$1')
    .replace(/([,;:])\s*\1+/g, '$1')
    .replace(/\(\s*\)/g, '')
    .replace(/,\s*,/g, ',')
    .replace(/^[,;:\s]+/, '')
    .replace(/\s+\./g, '.')
    .replace(/,(\s*[.;])/g, '$1')
    .replace(/\bof\s+of\b/gi, 'of')
    .replace(/\b(under|before|after)\s+(under|before|after)\b/gi, '$1')
    .trim();
  t = t.replace(/^([a-z])/, (m) => m.toUpperCase());
  t = t.replace(/([.!?]\s+)([a-z])/g, (m, a, b) => a + b.toUpperCase());
  if (t && !/[.!?]$/.test(t)) t += '.';
  return t;
}

function tidyKo(s) {
  let t = s
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:])/g, '$1')
    .replace(/,\s*,/g, ',')
    .replace(/^[,;:\s]+/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (t && !/[.!?]$/.test(t)) t += '.';
  return t;
}

/** Split a long English sentence at a safe boundary. Returns the parts (1 part = no split). */
function splitEn(text) {
  if (countWords(text) < 22) return [text];
  const marks = ['; ', ', but ', ', so '];
  let best = -1;
  let bestLen = 0;
  for (const mk of marks) {
    const i = text.indexOf(mk);
    if (i > 0 && i > text.length * 0.2 && i < text.length - 20) {
      if (best === -1 || i < best) { best = i; bestLen = mk.length; }
    }
  }
  if (best === -1) return [text];
  const left = text.slice(0, best).trim();
  let right = text.slice(best + bestLen).trim();
  if (!right) return [text];
  right = right[0].toUpperCase() + right.slice(1);
  const leftFixed = /[.!?]$/.test(left) ? left : left + '.';
  // the right part may still be long: split once more if needed
  const rest = splitEn(right);
  return [leftFixed, ...rest];
}

/** Split a long Korean sentence at a sentence-initial connective. */
function splitKo(text) {
  if (countEojeol(text) < 30) return [text];
  const re = /,\s*(아울러|또한|다만)\s*,?\s*/;
  const m = re.exec(text);
  if (!m || m.index < text.length * 0.25) return [text];
  const left = text.slice(0, m.index).trim();
  const conn = { 아울러: '또 ', 또한: '또한 ', 다만: '하지만 ' }[m[1]] || '';
  let right = conn + text.slice(m.index + m[0].length).trim();
  if (!left || !right) return [text];
  const leftFixed = /[.!?]$/.test(left) ? left : left + '.';
  if (leftFixed.length < 8) return [text];
  return [leftFixed, right];
}

/**
 * Rewrite one sentence into a single plain-language suggestion.
 * @returns {{plain:string, parts:string[], edits:Array, split:boolean, changed:boolean}}
 */
export function rewriteSentence(sentence, lang) {
  const language = lang === 'ko' ? 'ko' : 'en';
  const original = String(sentence || '').trim();
  if (!original) return { plain: '', parts: [], edits: [], split: false, changed: false };
  const parts0 = language === 'ko' ? splitKo(original) : splitEn(original);
  const parts = [];
  const edits = [];
  for (const p of parts0) {
    const r = applyRules(p, language);
    for (const e of r.edits) {
      const hit = edits.find((x) => x.id === e.id);
      if (hit) hit.count += e.count;
      else edits.push({ ...e });
    }
    const tidied = language === 'ko' ? tidyKo(r.text) : tidyEn(r.text);
    parts.push(tidied);
  }
  const plain = language === 'ko' ? parts.join(' ') : parts.join(' ');
  return {
    plain,
    parts,
    edits,
    split: parts.length > 1,
    changed: plain !== original,
  };
}

/** Rewrite every sentence; returns aligned array. */
export function rewriteDocument(sentences, lang) {
  return sentences.map((s) => rewriteSentence(s, lang));
}
