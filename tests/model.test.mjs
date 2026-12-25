import test from 'node:test';
import assert from 'node:assert/strict';
import { MODEL } from '../public/src/model.js';
import { analyzeDocument, scoreSentence, bandFor, sigmoid, topContributions, BANDS } from '../public/src/readability.js';
import { SAMPLES, sampleById } from '../public/src/samples.js';
import { FEATURE_IDS } from '../public/src/features.js';

test('model: metadata and parameter shapes', () => {
  assert.equal(MODEL.type, 'logistic_regression');
  assert.equal(MODEL.features.length, 8);
  assert.equal(MODEL.weights.length, 8);
  assert.equal(MODEL.scaler.mean.length, 8);
  assert.equal(MODEL.scaler.std.length, 8);
  assert.deepEqual(MODEL.features, FEATURE_IDS);
});

test('model: reported cross-validation metrics clear a reasonable bar', () => {
  const cv = MODEL.metrics.cv5;
  assert.ok(cv.accuracy >= 0.9, `accuracy ${cv.accuracy}`);
  assert.ok(cv.auc >= 0.95, `auc ${cv.auc}`);
  assert.ok(cv.f1 >= 0.9);
  assert.equal(MODEL.metrics.cv5_pairwise.correct, MODEL.metrics.cv5_pairwise.pairs);
});

test('model: held-out probe accuracy is perfect on the shipped model', () => {
  const p = MODEL.metrics.probe;
  assert.ok(p, 'probe metrics present');
  assert.equal(p.tp + p.tn, p.n);
  assert.equal(p.accuracy, 1);
});

test('model: all weights are finite and non-negative (each feature pushes toward hard)', () => {
  for (const w of MODEL.weights) {
    assert.ok(Number.isFinite(w));
    assert.ok(w > 0, `weight ${w}`);
  }
  assert.ok(MODEL.weights[FEATURE_IDS.indexOf('jargon')] > MODEL.weights[FEATURE_IDS.indexOf('length')]);
});

test('sigmoid: known values', () => {
  assert.ok(Math.abs(sigmoid(0) - 0.5) < 1e-9);
  assert.ok(sigmoid(10) > 0.999);
  assert.ok(sigmoid(-10) < 0.001);
});

test('bandFor: thresholds', () => {
  assert.equal(bandFor(0).key, 'easy');
  assert.equal(bandFor(24.9).key, 'easy');
  assert.equal(bandFor(25).key, 'moderate');
  assert.equal(bandFor(50).key, 'hard');
  assert.equal(bandFor(75).key, 'very-hard');
  assert.equal(bandFor(100).key, 'very-hard');
  assert.equal(BANDS.length, 4);
});

test('scoreSentence: logit equals bias plus the contributions and p matches sigmoid', () => {
  const sc = scoreSentence('Pursuant to Section 14.2, residents shall submit applications no later than December 31, 2026.', 'en');
  const sum = sc.contrib.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(MODEL.bias + sum - sc.logit) < 1e-9);
  assert.ok(Math.abs(sigmoid(sc.logit) - sc.p) < 1e-9);
});

test('scoreSentence: hard vs plain ordering, English', () => {
  const hard = scoreSentence('Notwithstanding the foregoing, the Department may terminate the assistance in the event that the information provided is inaccurate.', 'en');
  const plain = scoreSentence('If the information you gave us is wrong, the office may end your help.', 'en');
  assert.ok(hard.score > 70, `hard ${hard.score}`);
  assert.ok(plain.score < 30, `plain ${plain.score}`);
  assert.ok(hard.score > plain.score);
});

test('scoreSentence: hard vs plain ordering, Korean', () => {
  const hard = scoreSentence('귀하의 가구가 난방비 지원 대상에 해당하는 경우, 2026년 12월 31일까지 신청서 및 주민등록등본을 제출하여 주시기 바랍니다.', 'ko');
  const plain = scoreSentence('난방비 지원을 받을 수 있다면 2026년 12월 31일까지 신청서와 주소가 적힌 서류를 내 주세요.', 'ko');
  assert.ok(hard.score > 70, `hard ${hard.score}`);
  assert.ok(plain.score < 30, `plain ${plain.score}`);
});

test('topContributions returns k sorted items with points', () => {
  const sc = scoreSentence('Pursuant to Section 14.2, residents shall submit applications.', 'en');
  const top = topContributions(sc, 3);
  assert.equal(top.length, 3);
  assert.ok(Math.abs(top[0].points) >= Math.abs(top[1].points));
  assert.ok(top[0].label && typeof top[0].points === 'number');
});

test('analyzeDocument: English notice sample', () => {
  const d = analyzeDocument(sampleById('en-notice').text);
  assert.equal(d.lang, 'en');
  assert.equal(d.sentenceCount, 5);
  assert.equal(d.hardCount, 5);
  assert.ok(d.score > 80, `score ${d.score}`);
  assert.equal(d.band.key, 'very-hard');
  assert.ok(d.fkGrade > 14);
  assert.ok(d.termsFound > 20);
  assert.ok(d.words > 100);
});

test('analyzeDocument: Korean notice sample', () => {
  const d = analyzeDocument(sampleById('ko-notice').text);
  assert.equal(d.lang, 'ko');
  assert.equal(d.sentenceCount, 5);
  assert.ok(d.score > 80);
  assert.equal(d.fkGrade, null);
  assert.equal(d.distribution['very-hard'], 5);
});

test('analyzeDocument: all four samples load and score as hard officialese', () => {
  assert.equal(SAMPLES.length, 4);
  for (const s of SAMPLES) {
    const d = analyzeDocument(s.text);
    assert.equal(d.lang, s.lang, s.id);
    assert.ok(d.sentenceCount >= 4, `${s.id} sentences ${d.sentenceCount}`);
    assert.ok(d.score > 70, `${s.id} score ${d.score}`);
  }
});

test('analyzeDocument: Korean samples have English translations for every sentence', () => {
  for (const s of SAMPLES.filter((x) => x.translations)) {
    const d = analyzeDocument(s.text);
    assert.equal(s.translations.length, d.sentenceCount, s.id);
    for (const t of s.translations) assert.ok(t.length > 20);
  }
});

test('analyzeDocument: empty text yields zero sentences and no crash', () => {
  const d = analyzeDocument('');
  assert.equal(d.sentenceCount, 0);
  assert.equal(d.score, 0);
  assert.equal(d.hardCount, 0);
});

test('analyzeDocument: plain text scores in the bottom bands', () => {
  const d = analyzeDocument('Hi. We keep your email so we can send receipts. We do not sell it to anyone.');
  assert.ok(d.score < 25, `score ${d.score}`);
  assert.equal(d.band.key, 'easy');
});
