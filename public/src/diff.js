// Word-level diff (LCS) between an original sentence and its plain suggestion.

const NO_SPACE_BEFORE = new Set([',', '.', ';', ':', '!', '?', ')', ']', '%', '”', '’']);
const NO_SPACE_AFTER = new Set(['(', '[']);

export function tokenize(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean);
}

function norm(tok, lang) {
  return lang === 'ko' ? tok : tok.toLowerCase();
}

/**
 * @returns {{op:'same'|'del'|'ins', text:string}[]} merged diff operations
 */
export function diffWords(a, b, lang = 'en') {
  const A = tokenize(a);
  const B = tokenize(b);
  const n = A.length;
  const m = B.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = norm(A[i], lang) === norm(B[j], lang) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const ops = [];
  let i = 0;
  let j = 0;
  const push = (op, text) => {
    const last = ops[ops.length - 1];
    if (last && last.op === op) last.text += ' ' + text;
    else ops.push({ op, text });
  };
  while (i < n && j < m) {
    if (norm(A[i], lang) === norm(B[j], lang)) { push('same', B[j]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { push('del', A[i]); i++; }
    else { push('ins', B[j]); j++; }
  }
  while (i < n) push('del', A[i++]);
  while (j < m) push('ins', B[j++]);
  return ops;
}

/** Join diff ops into display text, avoiding a space before punctuation for Latin text. */
export function joinTokens(tokens) {
  let out = '';
  for (const t of tokens) {
    if (!out) { out = t; continue; }
    const prevLast = out[out.length - 1];
    const noSpace = NO_SPACE_BEFORE.has(t[0]) || NO_SPACE_AFTER.has(prevLast);
    out += (noSpace ? '' : ' ') + t;
  }
  return out;
}
