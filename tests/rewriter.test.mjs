import test from 'node:test';
import assert from 'node:assert/strict';
import { rewriteSentence, rewriteDocument } from '../public/src/rewriter.js';

test('rewrite EN: shall → must, pursuant to → under', () => {
  const r = rewriteSentence('Pursuant to Section 14.2, residents shall submit applications.', 'en');
  assert.match(r.plain, /^Under Section 14\.2, residents must submit applications\.$/);
  assert.equal(r.changed, true);
  const ids = r.edits.map((e) => e.id);
  assert.ok(ids.includes('en-pursuant-to'));
  assert.ok(ids.includes('en-shall'));
});

test('rewrite EN: shall not → must not', () => {
  const r = rewriteSentence('You shall not utilize the service for any commercial purpose.', 'en');
  assert.match(r.plain, /must not use the service/);
});

test('rewrite EN: phrases in the middle of a sentence', () => {
  const r = rewriteSentence('You are required to provide written notification prior to the termination of your policy.', 'en');
  assert.match(r.plain, /must give written notice before the end of your policy/);
});

test('rewrite EN: keeps capitalised names untouched', () => {
  const r = rewriteSentence('Under Section 14.2 of the Municipal Assistance Ordinance, residents shall apply.', 'en');
  assert.match(r.plain, /Municipal Assistance Ordinance/);
});

test('rewrite EN: long sentence with semicolon is split', () => {
  const s = 'You may withdraw your consent at any time; we will cease processing your personal information within a reasonable period subsequent to receipt of your request.';
  const r = rewriteSentence(s, 'en');
  assert.equal(r.split, true);
  assert.equal(r.parts.length, 2);
  assert.match(r.plain, /You may withdraw your consent at any time\. We will stop/);
});

test('rewrite EN: short sentence is never split', () => {
  const r = rewriteSentence('You may withdraw consent at any time; we will stop using your data.', 'en');
  assert.equal(r.split, false);
});

test('rewrite EN: removal rules clean up spacing and punctuation', () => {
  const r = rewriteSentence('Please be advised that applications are due.', 'en');
  assert.equal(r.plain, 'Applications are due.');
});

test('rewrite EN: "are requested to refrain from contacting" becomes natural', () => {
  const s = 'Notification shall be dispatched after review, and applicants are requested to refrain from contacting the office during the period of evaluation.';
  const r = rewriteSentence(s, 'en');
  assert.match(r.plain, /applicants are asked to not contact the office during evaluation/);
});

test('rewrite EN: no dictionary term leaves text unchanged and changed=false', () => {
  const s = 'The meeting starts at nine in the morning.';
  const r = rewriteSentence(s, 'en');
  assert.equal(r.changed, false);
  assert.equal(r.edits.length, 0);
  assert.equal(r.plain, s);
});

test('rewrite KO: 귀하 and ~하여 주시기 바랍니다', () => {
  const r = rewriteSentence('귀하의 가구는 신청서를 제출하여 주시기 바랍니다.', 'ko');
  assert.equal(r.plain, '고객님의 가구는 신청서를 제출해 주세요.');
  assert.ok(r.edits.length >= 2);
});

test('rewrite KO: ~하는 경우 → 하면, 및 → comma', () => {
  const r = rewriteSentence('지원 대상에 해당하는 경우, 신청서 및 등본을 제출하시기 바랍니다.', 'ko');
  assert.match(r.plain, /해당하면, 신청서, 등본을 제출해 주세요\./);
});

test('rewrite KO: 다만 → 하지만 and 아울러 → 그리고', () => {
  const r = rewriteSentence('다만, 소득이 기준을 초과하는 경우에는 제외될 수 있습니다.', 'ko');
  assert.match(r.plain, /^하지만 소득이 기준을 초과하면 빠질 수 있습니다\.$/);
  const r2 = rewriteSentence('아울러, 기한 내에 신청하시기 바랍니다.', 'ko');
  assert.match(r2.plain, /^그리고 정한 날까지 신청하세요\.$/);
});

test('rewrite KO: 로 인하여 keeps a space before 때문에', () => {
  const r = rewriteSentence('질병으로 인하여 입원한 경우 보험금이 지급됩니다.', 'ko');
  assert.match(r.plain, /질병 때문에 입원했을 때 보험금이 나옵니다\./);
});

test('rewrite KO: 받은 경우에는 → 받으면 (no stray 에는)', () => {
  const r = rewriteSentence('치료를 받은 경우에는 보험금이 지급됩니다.', 'ko');
  assert.match(r.plain, /치료를 받으면 보험금이 나옵니다\./);
  assert.ok(!r.plain.includes('에는'));
});

test('rewrite KO: 금지되어 있습니다 → 안 됩니다', () => {
  const r = rewriteSentence('허위로 신고한 경우 지원이 금지되어 있습니다.', 'ko');
  assert.match(r.plain, /지원이 안 됩니다\./);
});

test('rewrite KO: plain sentence is unchanged', () => {
  const s = '이사를 가면 14일 안에 주민센터에 알려야 합니다.';
  const r = rewriteSentence(s, 'ko');
  assert.equal(r.changed, false);
  assert.equal(r.plain, s);
});

test('rewriteSentence: empty input returns empty result', () => {
  const r = rewriteSentence('', 'en');
  assert.equal(r.plain, '');
  assert.equal(r.changed, false);
  assert.deepEqual(r.parts, []);
});

test('rewriteDocument: aligned with input sentences', () => {
  const input = ['Shall I go?', 'The cat sat on the mat.'];
  const out = rewriteDocument(input, 'en');
  assert.equal(out.length, 2);
  assert.match(out[0].plain, /^Must I go\?$/);
  assert.equal(out[1].changed, false);
});
