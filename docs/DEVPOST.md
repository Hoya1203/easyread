# Devpost submission — 12 days of AI

- **Hackathon:** https://12-days-of-ai.devpost.com/ · Category: **AI for People (Health, Science & Accessibility)**
- **Team:** solo ("Working solo"), registered 2026-12-23 with leejh12031203@gmail.com
- **Deadline:** 2027-01-14 14:45 KST (submission window opened 2026-12-25 15:00 KST)
- **Project name:** EasyRead — plain language for official documents
- **Tagline:** Paste a notice, policy or insurance clause in English or Korean. EasyRead scores every sentence, explains why it's hard, and suggests a plainer rewrite — on-device, no upload.
- **Story:** docs/devpost_story.md (same text as the public project page)
- **Live app:** https://easyread-5v2.pages.dev (Cloudflare Pages project `easyread`)
- **Repo:** https://github.com/Hoya1203/easyread (public, MIT, commit f3db3e4 + follow-ups)
- **Model card:** https://easyread-5v2.pages.dev/model.html
- **Demo video:** https://youtu.be/cl2WZfGTq98 — YouTube **unlisted**, 3:27, English narration (edge-tts) + real app captures (Playwright), uploaded to Hoya (@Hoyas_Notepad) 2026-12-25 15:43 KST
- **Gallery (5, 3:2):** home · sentence-by-sentence analysis · "Why this score?" · plain version panel · Korean notice with translations (in submission/)
- **Thumbnail:** submission/thumbnail.png (1500×1000)
- **Built with:** javascript · html · css3 · web · accessibility · korean · nlp · machine-learning · logistic-regression · cloudflare-pages · playwright · nodejs · speech-synthesis · github
- **Try it out links:** https://easyread-5v2.pages.dev · https://github.com/Hoya1203/easyread
- **Verification:** 81/81 unit tests (`node --test`); 82/82 Playwright checks on local *and* live URL; zero console errors; zero third-party requests
- **Submitted:** ✅ **2026-12-25 15:50 KST** — "Project submitted!", 5/5 steps, project id `1365580`, editable until 2027-01-14 14:45 KST
  - Public project page: https://devpost.com/software/easyread-plain-language-for-official-documents
  - Manage: https://devpost.com/submit-to/32296-12-days-of-ai/manage/submissions/1365580-easyread-plain-language-for-official-documents/project-overview
  - Category selected via *Sponsor / Special Prizes*: **AI for People — First Place** + **AI for People — Second Place** (both selected)
  - Team: solo (주호 이 @leejh12031203)
- **Evidence screenshots:** `downloads/hackathon-12days-20261225/devpost-submitted-2026-12-25.png`, `devpost-manage-submitted-2026-12-25.png`, `youtube-published-2026-12-25.png`, `easyread-demo-3m27s.mp4`

## Reproduce

```bash
npm test                                                # 81 unit tests
python3 e2e/e2e.py                                      # 82 checks, local
python3 e2e/e2e.py https://easyread-5v2.pages.dev/      # 82 checks, live
npm run train                                           # re-extract features + retrain the model
python3 tools/deploy_cf.py easyread                     # Cloudflare Pages direct upload
```

## Video pipeline

```bash
cd video
python3 tts.py                                          # narration (edge-tts, en-US-AvaMultilingualNeural)
python3 make_plates.py && python3 capture_shots.py      # stills + tests plate from the live site
python3 record_clips.py                                 # 3 real interaction clips (Playwright video)
python3 build_video.py all                              # 1920x1080 frames + ffmpeg render → submission/demo.mp4
python3 gallery_shots.py                                # 5 gallery images + thumbnail (1200x800 @1.25)
```
