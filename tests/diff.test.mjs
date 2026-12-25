import test from 'node:test';
import assert from 'node:assert/strict';
import { diffWords, tokenize, joinTokens } from '../public/src/diff.js';

test('tokenize splits on whitespace and keeps punctuation', () => {
  assert.deepEqual(tokenize('You shall apply, now.'), ['You', 'shall', 'apply,', 'now.']);
  assert.deepEqual(tokenize('  '), []);
});

test('diffWords: identical sentences are all same', () => {
  const ops = diffWords('The cat sat on the mat.', 'The cat sat on the mat.');
  assert.equal(ops.length, 1);
  assert.equal(ops[0].op, 'same');
});

test('diffWords: word replacement yields del + ins', () => {
  const ops = diffWords('You shall apply.', 'You must apply.');
  assert.deepEqual(ops.map((o) => o.op), ['same', 'del', 'ins', 'same']);
  assert.equal(ops.find((o) => o.op === 'del').text, 'shall');
  assert.equal(ops.find((o) => o.op === 'ins').text, 'must');
});

test('diffWords: case-insensitive for English', () => {
  const ops = diffWords('The form. You shall apply.', 'The form. You shall apply.');
  assert.ok(ops.every((o) => o.op === 'same'));
  const ops2 = diffWords('Residents Shall apply.', 'residents shall apply.');
  assert.ok(ops2.every((o) => o.op === 'same'));
});

test('diffWords: insertion only', () => {
  const ops = diffWords('Apply now.', 'Apply for help now.');
  assert.ok(ops.some((o) => o.op === 'ins'));
  assert.ok(!ops.some((o) => o.op === 'del'));
});

test('diffWords: reconstruction of the plain side equals the rewrite', () => {
  const a = 'Applicants shall furnish documentation.';
  const b = 'Applicants must give documents.';
  const ops = diffWords(a, b);
  const rebuilt = joinTokens(ops.filter((o) => o.op !== 'del').flatMap((o) => tokenize(o.text)));
  assert.equal(rebuilt, b);
});

test('diffWords: Korean tokens diff by eojeol', () => {
  const ops = diffWords('신청서를 제출하여 주시기 바랍니다.', '신청서를 제출해 주세요.');
  assert.ok(ops.some((o) => o.op === 'del'));
  assert.ok(ops.some((o) => o.op === 'ins'));
});
