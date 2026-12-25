import test from 'node:test';
import assert from 'node:assert/strict';
import { findGlossary, EN_ENTRIES, KO_ENTRIES } from '../public/src/glossary.js';

test('glossary: entries have unique ids', () => {
  const ids = [...EN_ENTRIES, ...KO_ENTRIES].map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('glossary: every entry has term, why and pattern', () => {
  for (const e of [...EN_ENTRIES, ...KO_ENTRIES]) {
    assert.ok(e.term, `term missing on ${e.id}`);
    assert.ok(e.why, `why missing on ${e.id}`);
    assert.ok(e.pattern instanceof RegExp, `pattern missing on ${e.id}`);
  }
});

test('findGlossary EN: finds shall and pursuant to, longest match wins', () => {
  const t = findGlossary('Pursuant to the rules, you shall apply.', 'en');
  const terms = t.map((x) => x.term);
  assert.deepEqual(terms, ['pursuant to', 'shall']);
  assert.equal(t[0].plain, 'under');
  assert.equal(t[1].plain, 'must');
});

test('findGlossary EN: "shall be required to" beats "shall"', () => {
  const t = findGlossary('Applicants shall be required to furnish proof.', 'en');
  assert.equal(t[0].term, 'shall be required to');
  assert.ok(!t.some((x) => x.term === 'shall'));
  assert.ok(t.some((x) => x.term === 'furnish'));
});

test('findGlossary EN: matches are non-overlapping and sorted', () => {
  const t = findGlossary('The applicant shall not be entitled to reimbursement.', 'en');
  for (let i = 1; i < t.length; i++) assert.ok(t[i].start >= t[i - 1].end);
});

test('findGlossary EN: does not match "such as"', () => {
  const t = findGlossary('Bring documents such as a passport.', 'en');
  assert.equal(t.length, 0);
});

test('findGlossary EN: case-insensitive match', () => {
  const t = findGlossary('Prior To the meeting, review the form.', 'en');
  assert.equal(t[0].term, 'prior to');
});

test('findGlossary KO: 귀하 → 고객님 with Korean explanation', () => {
  const t = findGlossary('귀하의 가구가 대상입니다.', 'ko');
  assert.equal(t[0].term, '귀하');
  assert.equal(t[0].plain, '고객님');
  assert.ok(t[0].whyKo && t[0].whyKo.length > 0);
});

test('findGlossary KO: 제출하여 주시기 바랍니다 beats 하시기 바랍니다', () => {
  const t = findGlossary('신청서를 제출하여 주시기 바랍니다.', 'ko');
  assert.ok(t.some((x) => x.term === '제출하여 주시기 바랍니다'));
  assert.ok(!t.some((x) => x.term === '~하시기 바랍니다'));
});

test('findGlossary KO: spacing offsets slice the original correctly', () => {
  const s = '다만, 소득이 기준 중위소득 75%를 초과하는 경우에는 지원이 제외될 수 있으며, 허위로 신고한 사실이 확인될 경우 지원이 금지되어 있습니다.';
  const t = findGlossary(s, 'ko');
  for (const x of t) assert.equal(s.slice(x.start, x.end), x.matched);
  assert.ok(t.some((x) => x.term === '기준 중위소득'));
  assert.ok(t.some((x) => x.term === '금지되어 있습니다'));
});

test('findGlossary: no-rule glossary entries set canRewrite=false', () => {
  const t = findGlossary('보험금 청구권은 3년 후 소멸합니다.', 'ko');
  const q = t.find((x) => x.term === '청구권');
  assert.ok(q && q.canRewrite === false);
});
