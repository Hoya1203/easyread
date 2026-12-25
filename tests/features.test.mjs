import test from 'node:test';
import assert from 'node:assert/strict';
import { extractFeatures, syllables, fleschKincaid, FEATURE_IDS, FEATURES } from '../public/src/features.js';

test('FEATURES has 8 ids in fixed order', () => {
  assert.equal(FEATURES.length, 8);
  assert.deepEqual(FEATURE_IDS, ['length', 'longWord', 'jargon', 'passive', 'nominal', 'clause', 'negation', 'number']);
});

test('syllables: basic counts', () => {
  assert.equal(syllables('cat'), 1);
  assert.equal(syllables('policy'), 3);
  assert.equal(syllables('application'), 4);
  assert.equal(syllables('termination'), 4);
});

test('extractFeatures EN: plain sentence has zero jargon', () => {
  const f = extractFeatures('You can apply by December 31 if you qualify.', 'en');
  assert.equal(f.counts.jargon, 0);
  assert.equal(f.values[2], 0);
  assert.equal(f.lang, 'en');
});

test('extractFeatures EN: legalese is detected', () => {
  const f = extractFeatures('Pursuant to Section 14.2, eligible residents shall submit applications no later than December 31, 2026.', 'en');
  assert.ok(f.counts.jargon >= 2, `jargon count ${f.counts.jargon}`);
  assert.ok(f.values[2] > 0);
  assert.ok(f.counts.number >= 2);
});

test('extractFeatures EN: passive voice counted', () => {
  const f = extractFeatures('The form is required to be submitted by the applicant.', 'en');
  assert.ok(f.counts.passive >= 1);
});

test('extractFeatures EN: nominalisations counted', () => {
  const f = extractFeatures('Notification of the determination requires documentation and compliance.', 'en');
  assert.ok(f.counts.nominal >= 2);
});

test('extractFeatures EN: long words share between 0 and 1', () => {
  const f = extractFeatures('Administrative documentation necessitates comprehensive evaluation.', 'en');
  assert.ok(f.values[1] > 0.5 && f.values[1] <= 1);
});

test('extractFeatures EN: rate features are capped at 40', () => {
  const f = extractFeatures('Shall shall shall shall shall shall shall shall.', 'en');
  assert.ok(f.values[2] <= 40);
});

test('extractFeatures KO: plain Korean sentence has few features', () => {
  const f = extractFeatures('이사를 가면 14일 안에 전입신고를 해야 합니다.', 'ko');
  assert.equal(f.lang, 'ko');
  assert.equal(f.counts.jargon, 0);
  assert.ok(f.counts.number >= 1);
});

test('extractFeatures KO: officialese has jargon and complex patterns', () => {
  const f = extractFeatures('귀하의 가구가 난방비 지원 대상에 해당하는 경우, 2026년 12월 31일까지 신청서 및 주민등록등본을 제출하여 주시기 바랍니다.', 'ko');
  assert.ok(f.counts.jargon >= 3, `jargon ${f.counts.jargon}`);
  assert.ok(f.counts.clause >= 1);
  assert.ok(f.values[3] > 0, 'passive rate');
});

test('extractFeatures KO: passive markers counted', () => {
  const f = extractFeatures('지원이 제외되며 통지되어야 합니다.', 'ko');
  assert.ok(f.counts.passive >= 2);
});

test('extractFeatures: every value is a finite number', () => {
  for (const [txt, lang] of [['Hello world.', 'en'], ['안녕하세요.', 'ko'], ['', 'en'], ['12345', 'ko']]) {
    const f = extractFeatures(txt, lang);
    assert.equal(f.values.length, 8);
    for (const v of f.values) assert.ok(Number.isFinite(v), `${txt} -> ${v}`);
  }
});

test('fleschKincaid: short plain sentence is low, legalese is high', () => {
  const plain = fleschKincaid('You can apply by December 31 if you qualify.');
  const hard = fleschKincaid('Pursuant to Section 14.2 of the Municipal Assistance Ordinance, eligible residents shall submit applications no later than December 31, 2026.');
  assert.ok(plain < 8, `plain ${plain}`);
  assert.ok(hard > 14, `hard ${hard}`);
});

test('fleschKincaid: empty text returns null', () => {
  assert.equal(fleschKincaid(''), null);
});
