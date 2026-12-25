// Sentence segmentation and language detection for English and Korean.
// Dependency-free ES module (browser + Node).

const HANGUL = /[\uAC00-\uD7A3\u1100-\u11FF\u3130-\u318F]/;

/** Detect the document language: 'ko' when Hangul makes up a meaningful share of letters. */
export function detectLanguage(text) {
  const s = String(text || '');
  const hangul = (s.match(/[\uAC00-\uD7A3]/g) || []).length;
  const latin = (s.match(/[A-Za-z]/g) || []).length;
  if (hangul === 0 && latin === 0) return 'en';
  return hangul / (hangul + latin + 1e-9) > 0.25 ? 'ko' : 'en';
}

/** Split text into paragraphs (blank-line separated, each trimmed). */
export function splitParagraphs(text) {
  return String(text || '')
    .replace(/\r\n?/g, '\n')
    .split(/\n+/)
    .map((p) => p.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean);
}

// Abbreviations that carry a period but do not end a sentence.
const EN_ABBREV = new Set([
  'mr', 'mrs', 'ms', 'dr', 'prof', 'sr', 'jr', 'st', 'vs', 'etc', 'e.g', 'i.e', 'eg', 'ie',
  'inc', 'ltd', 'co', 'corp', 'no', 'fig', 'art', 'sec', 'para', 'pp', 'p', 'al', 'approx',
  'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec',
  'u.s', 'u.k', 'u.s.a', 'a.m', 'p.m', 'ph.d', 'm.d', 'b.a', 'm.a',
]);

const CLOSERS = new Set(['"', "'", '\u201d', '\u2019', ')', ']', '\u300d', '\u300f', '\u00bb']);

function nextSignificant(text, i) {
  for (let j = i; j < text.length; j++) {
    const c = text[j];
    if (c === ' ' || c === '\t' || c === '\n') return { idx: j, ch: text[j], space: true };
    return { idx: j, ch: c, space: false };
  }
  return { idx: text.length, ch: '', space: false };
}

function isSentenceBoundary(text, i) {
  // text[i] is the terminator (. ? ! or Korean equivalents)
  const ch = text[i];
  let j = i + 1;
  // consume repeated terminators and closing quotes/brackets
  while (j < text.length && (text[j] === ch || CLOSERS.has(text[j]))) j++;
  if (j < text.length && !/\s/.test(text[j])) return false; // "3.14", "e.g.x", "Mr.Smith"
  if (ch === '.') {
    // decimal numbers and initialisms
    const before = text.slice(Math.max(0, i - 12), i);
    const prevChar = text[i - 1] || '';
    const nextChar = (text.slice(j).match(/\S/) || [''])[0];
    if (/\d$/.test(prevChar) && /\d/.test(nextChar)) return false;
    // abbreviation: look at the word before the dot
    const m = before.match(/([A-Za-z][A-Za-z.]*)$/);
    if (m) {
      const w = m[1].toLowerCase();
      const bare = w.replace(/\.+$/, '');
      if (EN_ABBREV.has(bare)) return false;
      // single-letter initial: "John F. Kennedy", "U.S. law" handled by u.s above
      if (/^[A-Za-z]$/.test(m[1]) && /^[A-Z]$/.test(m[1])) return false;
    }
    return true;
  }
  return true;
}

/** Split one paragraph into sentences (keeps the original text, trims edges). */
export function splitSentencesInParagraph(para, lang) {
  const text = String(para || '').trim();
  if (!text) return [];
  const out = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c !== '.' && c !== '?' && c !== '!' && c !== '\u3002' && c !== '\uff1f' && c !== '\uff01') continue;
    if (isSentenceBoundary(text, i)) {
      let end = i + 1;
      while (end < text.length && (text[end] === '?' || text[end] === '!' || text[end] === '.' || CLOSERS.has(text[end]))) end++;
      const seg = text.slice(start, end).trim();
      if (seg) out.push(seg);
      start = end;
      i = end - 1;
    }
  }
  const tail = text.slice(start).trim();
  if (tail) out.push(tail);
  return out;
}

/** Flat list of sentences in document order. */
export function splitSentences(text, lang) {
  const language = lang || detectLanguage(text);
  const out = [];
  for (const p of splitParagraphs(text)) {
    const parts = splitSentencesInParagraph(p, language);
    for (const s of parts) out.push(s);
  }
  return out;
}

export function countEojeol(sentence) {
  return String(sentence || '').trim().split(/\s+/).filter((t) => /[\uAC00-\uD7A3A-Za-z0-9]/.test(t)).length;
}

export function countWords(sentence) {
  const m = String(sentence || '').match(/[A-Za-z0-9]+(?:['\u2019-][A-Za-z0-9]+)*/g);
  return m ? m.length : 0;
}
