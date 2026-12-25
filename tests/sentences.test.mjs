import test from 'node:test';
import assert from 'node:assert/strict';
import { detectLanguage, splitSentences, splitParagraphs, countWords, countEojeol } from '../public/src/sentences.js';

test('detectLanguage: Korean notice is ko', () => {
  assert.equal(detectLanguage('귀하의 가구가 난방비 지원 대상에 해당하는 경우 제출하여 주시기 바랍니다.'), 'ko');
});

test('detectLanguage: English notice is en', () => {
  assert.equal(detectLanguage('Pursuant to Section 14.2, eligible residents shall submit applications.'), 'en');
});

test('detectLanguage: empty text defaults to en', () => {
  assert.equal(detectLanguage(''), 'en');
});

test('splitSentences EN: basic three sentences', () => {
  const s = splitSentences('First sentence here. Second one follows! And a third?');
  assert.equal(s.length, 3);
  assert.equal(s[2], 'And a third?');
});

test('splitSentences EN: decimals are not sentence breaks', () => {
  const s = splitSentences('The rate is 3.14 percent. It rose to 4.5 in May.');
  assert.equal(s.length, 2);
  assert.match(s[0], /3\.14 percent/);
});

test('splitSentences EN: common abbreviations do not split', () => {
  const s = splitSentences('Dr. Kim works at Acme Inc. in the U.S. and lives on Main St. today.');
  assert.equal(s.length, 1);
});

test('splitSentences EN: month abbreviations do not split', () => {
  const s = splitSentences('The deadline is Dec. 31, 2026. Apply early.');
  assert.equal(s.length, 2);
});

test('splitSentences EN: semicolons stay inside the sentence', () => {
  const s = splitSentences('You may withdraw consent at any time; we will stop using your data.');
  assert.equal(s.length, 1);
});

test('splitSentences EN: closing quote stays with its sentence', () => {
  const s = splitSentences('She said "Apply now." Then she left.');
  assert.equal(s.length, 2);
  assert.equal(s[0], 'She said "Apply now."');
});

test('splitSentences KO: Korean sentences split on periods', () => {
  const text = '귀하의 가구가 지원 대상에 해당하는 경우 제출하여 주시기 바랍니다. 신청인은 서류를 준비하여 방문하시기 바랍니다. 결과는 별도로 통지됩니다.';
  const s = splitSentences(text, 'ko');
  assert.equal(s.length, 3);
});

test('splitSentences KO: 75% and decimals do not split', () => {
  const s = splitSentences('소득이 75%를 초과하는 경우 제외될 수 있습니다. 다음 문장입니다.', 'ko');
  assert.equal(s.length, 2);
});

test('splitParagraphs: blank lines separate paragraphs', () => {
  const p = splitParagraphs('One.\n\nTwo.');
  assert.equal(p.length, 2);
  assert.equal(splitParagraphs('One.\nTwo.\nThree.').length, 3);
});

test('splitSentences: newline without period ends a block sentence', () => {
  const s = splitSentences('Heading line\nBody sentence.');
  assert.equal(s.length, 2);
});

test('countWords / countEojeol', () => {
  assert.equal(countWords('You shall not utilize the service.'), 6);
  assert.equal(countEojeol('신청서 및 주민등록등본을 제출하여 주시기 바랍니다.'), 6);
});

test('splitSentences: empty input returns empty array', () => {
  assert.deepEqual(splitSentences(''), []);
  assert.deepEqual(splitSentences('   \n  '), []);
});
