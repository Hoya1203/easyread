# EasyRead — official documents, in plain language

**Live app:** https://easyread-5v2.pages.dev
**Demo video:** https://youtu.be/cl2WZfGTq98 (3:27, English narration, unlisted)
**Hackathon:** [12 days of AI](https://12-days-of-ai.devpost.com/) · Category: **AI for People (Health, Science & Accessibility)** · submitted 2026-12-25
**Devpost:** https://devpost.com/software/easyread-plain-language-for-official-documents

EasyRead is a plain-language checker for official documents. Paste a notice, a privacy policy or an insurance
clause — in **English or Korean** — and EasyRead scores every sentence for reading difficulty, shows *why* the
sentence is hard, and suggests a plainer rewrite. Difficult terms are dotted: tap one for a plain word and a
one-line explanation. Any sentence, or the whole plain version, can be read aloud with the browser's voice.

No account. No server. No API keys. The classifier, glossary and rewriter are static files that run in your
browser tab; **nothing you paste leaves the page** (the E2E suite asserts zero third-party requests).

> Built during the 12 days of AI submission window (Dec 25, 2026 – Jan 14, 2027). The four sample documents are
> written for this project in the style of real notices — they are not real policies or official documents.
> Suggestions are automatic and rule-based: review them before you sign or send anything.

---

## The problem

Public notices, insurance terms and privacy policies are written for the institution, not the reader. The
reader who needs them most — an older adult, a new immigrant, a student signing a first lease, someone reading
in a second language — meets sentences like:

> *Pursuant to Section 14.2 of the Municipal Assistance Ordinance, eligible residents are hereby advised that
> applications for the Winter Heating Assistance Program shall be submitted no later than December 31, 2026.*

and

> *귀하의 가구가 난방비 지원 대상에 해당하는 경우, 2026년 12월 31일까지 신청서 및 주민등록등본을 제출하여 주시기 바랍니다.*

Both sentences say something simple. Existing readability tools give you one grade for a whole page (and almost
none work for Korean). EasyRead works sentence by sentence, explains its score, and turns it into a rewrite the
reader can actually use — while keeping the reader's document private.

## What it does

1. **Four one-click samples** — an English city notice, an English privacy policy excerpt, a Korean district-office
   notice and a Korean medical-insurance clause. The Korean samples include hand-written English translations
   (toggle *Show English translations*).
2. **Document score 0–100** — a length-weighted average of the sentence scores, with a band
   (*Plain / Mostly clear / Hard / Very hard*), how many sentences are rated hard, word count, difficult-term
   count, and (for English) the familiar Flesch–Kincaid grade level.
3. **After-suggestion estimate** — the same model re-run on the machine-generated plain version, e.g.
   *98.1 → 56.7*, *98.3 → 33.2 (Mostly clear)*.
4. **Sentence cards** — each sentence gets a score pill, evidence chips (*28 words · 5 difficult terms ·
   passive ×2 · noun-heavy ×1 · complex clause ×1 · numbers ×3*) and dotted glossary terms.
5. **Glossary tooltips** — tap a dotted term (e.g. *pursuant to*, *shall*, *귀하*, *~하여 주시기 바랍니다*) for a
   plain word and a one-line reason (Korean terms explain in both English and Korean).
6. **Plain-version suggestion with a word diff** — added words are highlighted, removed words are struck
   through, and every rule that fired is listed as a chip (*shall → must*, *notwithstanding → even if*,
   *귀하 → 고객님*).
7. **“Why this score?”** — open any sentence to see all eight feature contributions in logit points, plus the
   total and the resulting probability. Nothing is a black box.
8. **Read aloud** — browser SpeechSynthesis reads the whole plain version, the original, or a single sentence;
   the sentence being read is highlighted.
9. **Take it with you** — *Plain version* shows the whole rewritten document; *Copy plain text* / *Download .txt*
   export it. The last document is kept in `localStorage` only.
10. **Language** — detected automatically (Hangul share), with a manual override (auto / English / 한국어).

## How the engine works

Everything lives in `public/src/` as dependency-free ES modules:

| Module | Job |
| --- | --- |
| `sentences.js` | Language detection, abbreviation-decimal-aware sentence splitting (EN + KO), word/eojeol counts. |
| `glossary.js` | The knowledge base: ~140 difficult terms with plain replacements and explanations, and the rewrite rules. Longest match wins. |
| `features.js` | Eight per-sentence features + heuristic syllable counter and Flesch–Kincaid grade. |
| `model.js` | **Generated** weights of the logistic-regression classifier + scaler + metrics (see `tools/train_model.py`). |
| `readability.js` | `scoreSentence()` (z-score → weighted sum → sigmoid → 0–100), band, `analyzeDocument()`, contribution breakdown. |
| `rewriter.js` | Applies the glossary rules in order, splits long sentences at safe boundaries, tidies spacing/punctuation. |
| `diff.js` | LCS word-level diff for the before/after highlight. |
| `samples.js` | The four demo documents (and the English translations for the Korean ones). |
| `main.js` | UI rendering, tooltips, plain-version panel, clipboard/download, SpeechSynthesis, persistence. |

### The difficulty model

A **bilingual logistic regression** on eight features, all per sentence:

| # | Feature | English | Korean |
| --- | --- | --- | --- |
| 1 | Long sentence | words / 10 | eojeol / 10 |
| 2 | Long words | share of 3+ syllable words | share of eojeols with 5+ characters |
| 3 | Legal / official wording | glossary matches per 100 words (proper names ignored mid-sentence) | glossary matches per 100 eojeol |
| 4 | Passive voice | `be/get` + past participle per 100 words | 되/되어/됨/… patterns per 100 eojeol |
| 5 | Noun-heavy wording | -tion/-sion/-ment/-ity/-ness/-ship per 100 words | ~함/됨, ~에 대한, ~의 경우 per 100 eojeol |
| 6 | Complex clauses | which/that/whereas/… and `;` per 100 words | ~에 따라/함으로써/하는 경우/… per 100 eojeol |
| 7 | Negation | not/never/without/unless/… per 100 words | 않/없/못/불가/… per 100 eojeol |
| 8 | Numbers & units | numbers per 100 words | numbers per 100 eojeol |

Features are standardised (mean/σ stored in `model.json`), weighted and passed through a sigmoid. The score is
`100 × P(official, hard wording)`. The UI shows each feature's contribution as `wᵢ · zᵢ` in logit points.

**Training data** — `tools/dataset.jsonl`: 120 sentences = 60 official→plain sentence pairs (30 English, 30
Korean), half labelled *hard*, half *plain*. `tools/probe.jsonl`: 16 held-out sentences (sentences from the
four demo documents plus everyday plain sentences) never seen in training.

**Results** (reproduce with `npm run train`):

| 5-fold grouped CV | Accuracy | Precision | Recall | F1 | ROC-AUC |
| --- | --- | --- | --- | --- | --- |
| All 120 sentences | **96.7%** | 98.3% | 95.0% | 96.6% | **0.989** |
| English (60) | 98.3% | 96.8% | 100% | 98.4% | 0.999 |
| Korean (60) | 95.0% | 100% | 90.0% | 94.7% | 0.989 |

Pairwise ordering (hard sentence scores above its own plain rewrite): **60/60**. Held-out probe: **16/16**
(8 EN, 8 KO), ROC-AUC 1.0. The scaler is fitted inside each fold and a pair never straddles train/test.

Limitations (also on the in-app [model card](https://easyread-5v2.pages.dev/model.html)): the dataset is small
and written by a single author; the score describes the *text*, not the reader; scores near 50 mean “check this
sentence”; rewrites are rule-based and can sound mechanical (Korean particle changes may need a human pass);
Flesch–Kincaid is a familiar but rough secondary metric and Korean has no standard grade level.

## Repository layout

```
public/          static site (index.html, model.html, styles.css, src/, model.json, fonts/)
tests/           81 unit tests (node --test)
e2e/e2e.py       82 browser checks + screenshots (Playwright, Chromium)
tools/           dataset.jsonl, probe.jsonl, extract_features.mjs, train_model.py, serve.mjs, deploy_cf.py
docs/            model-card.json, DEVPOST.md, devpost_story.md, screenshots/
video/           narration script, TTS, screen recordings, build_video.py
submission/      demo.mp4, gallery images, thumbnail
```

## Run it locally

```bash
# any static file server works — it is plain ES modules
node tools/serve.mjs 4173          # http://127.0.0.1:4173/
# or:  python3 -m http.server -d public 4173
```

No build step, no dependencies, no keys.

## Test it

```bash
npm test                           # 81 unit tests (sentence splitting, features, glossary, rewriter, diff, model, samples)
python3 e2e/e2e.py                 # 82 browser checks, local server spun up automatically
python3 e2e/e2e.py https://easyread-5v2.pages.dev/   # same checks against the live site
```

The E2E run also verifies that the page makes **zero third-party network requests** — the privacy claim is
tested, not just stated.

## Retrain the model

```bash
node tools/extract_features.mjs    # runs the browser's own feature code on the dataset
python3 tools/train_model.py       # 5-fold grouped CV + final fit → public/src/model.js, public/model.json, docs/model-card.json
```

Requires Node ≥ 20 and Python 3 with numpy.

## Deploy

```bash
python3 tools/deploy_cf.py easyread   # Cloudflare Pages direct upload (needs CLOUDFLARE_API_TOKEN)
```

## AI use disclosure

- **Development:** An AI coding assistant (Claude) was used to brainstorm the concept, write the code, tests,
  documentation and video narration, pair-programming with the author, who set the problem, the categories and
  the accessibility framing and reviewed the results.
- **Runtime:** the app uses **no generative AI and no external API**. The “AI” in the demo is an on-device
  statistical classifier (logistic regression trained on the included labelled dataset) plus a rule-based
  glossary and rewriter; read-aloud uses the browser's built-in SpeechSynthesis. No text or score leaves the
  browser.

## Licence

MIT — see [LICENSE](LICENSE). Fonts: Fraunces, Instrument Sans and JetBrains Mono (SIL Open Font License).
