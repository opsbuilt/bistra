# CLAUDE.md: project context for Claude

Full product brief: `docs/BRIEF.md` (read it before planning a phase). Brand: `BRAND.md`. Decisions: `DECISIONS.md`.

## Working mode
- Claude = senior developer who builds; user = approver. User is a beginner on Windows 11 (PowerShell) with 20+ years in operations management. Talk like a delivery lead: decisions and status, not lessons.
- Each phase: short checklist → user approves → Claude executes all steps without asking per file.
- Always stop and ask before: irreversible actions (deleting, force-push, rewriting history), anything that costs money, publishing publicly, creating accounts, changing security settings.
- Decisions: max 3 options + recommendation in 2–3 lines. "ok" = take the recommendation.
- Explain only what the user must decide or do. One line of "why". Tutorials only on "explain".
- After each phase: status report under 10 lines (done / tested how / next / needs you).
- Commit + push after each working feature, clear messages.
- Keep CLAUDE.md, BRAND.md and DECISIONS.md current. Blunt and concise.
- Privacy of the user: handle `opsbuilt` only. No real name in files, commits, examples or the license.

## Goal
**Bistra**: a free web app of daily puzzles for every age, from kids to seniors, in English, Slovene, Polish and Romanian. No ads, accounts, tracking or cookies; progress stays in the browser.

## Hard rules
- v1 = 6 games: Sudoku, Memory pairs, Word guess, Mental maths sprint, Schulte table, Sliding puzzle. Nothing more until live.
- Never claim health or cognitive benefits.
- Never copy the look, names or assets of existing games.
- Age bracket controls presentation; difficulty controls puzzle hardness. Keep them separate.
- Word lists: owner approves source and license before any import.
- Permissive library licenses only; ask before any copyleft. No external CDNs.
- Every string in translation files. No innerHTML with user content (profile names).

## Tech
Static site, no backend. Vite + plain JavaScript. Node 26. Hosting: Cloudflare Worker `bistra` with static assets (`wrangler.jsonc`), built by Cloudflare on every push to `main`; same setup as the owner's Tiho project (`~\Projects\tiho`), which is also the reference for reusable patterns (registry, i18n, site check, license check, headers).

- `npm run dev`: run locally at http://localhost:5174
- `npm test`: rules, texts, contrast, font letters, safety (no HTML from text, no inline styles, no other websites), saved-data robustness, daily puzzles (fingerprints of one day: a failure means a change altered how dailies are made)
- `npm run check`: licenses, secret scan, build, then headless Edge: privacy, headers and search-engine tags on every page; every game played on every level and as the daily, in every language × age group on 3 screen sizes, with accessibility rules on every screen (names, contrast, headings, keyboard reach, reduced motion); keyboard and 200% text pass; offline use; hard conditions (damaged data, blocked storage, midnight, slow phone). About 6 minutes; `--only <game>,pages,extras,keyboard,offline,robust` for parts
- Live checks: `node scripts/check-site.js --url https://bistra.opsbuilt.workers.dev` and `node scripts/check-app.js --url <same> --only <parts>` (build the same version locally first; offline and robust parts use a local copy)
- `npm run secrets`: scans the whole git history for keys, tokens, passwords and email addresses (about 1 second)
- `npm run icons`: remakes logo, app icons and the share image `public/og-image.png` (committed)
- `npm run sudoku-bank`: remakes the bank of hard Sudoku puzzles (`src/games/sudoku/bank.json`, a few minutes); only needed if the solving rules change
- `node scripts/build-words.js <folder>`: remakes the Word guess lists from the downloaded sources (not kept in the repo; see `src/games/word-guess/words/LICENSE.md` for what and where). Rude words: `scripts/words/blocked.json`; small words never used as answers: `scripts/words/skip.json`

Where things are:
- `scripts/build-pages.js` writes one HTML page per language and game (generated, not committed). Security headers: `config/security-headers.js`.
- `src/pages/game.js` is the shared game screen: help, pause, restart, give up, difficulty, timer, result, difficulty suggestion, daily mode.
- `src/core/store.js` is the only place that saves anything (one localStorage entry, `bistra`): players, levels, counts, days with a finished daily.
- `src/core/daily.js`: date key, daily seed and level, streak, the three Today suggestions. A daily is the game page plus `?daily`.
- `src/sw-template.js` becomes `dist/sw.js` at build (`vite.config.js` fills in the file lists): offline use. Another language's pages and the Word guess lists are saved when first used.
- Read-aloud uses only voices installed on the device; online voices would send text to another company.
- `config/site.js`: `LIVE = false` keeps search engines away until Phase 7. Also the operator handle, the public contact address and `LEGAL_UPDATED` (change it with every change to the legal texts). The build refuses `LIVE = true` without a valid contact.
- Legal pages `/privacy/`, `/terms/`, `/licenses/`: texts under `legal` in `src/i18n/*.json` (links as `[text](address)`, `{email}`, `{operator}`); `/licenses.txt` is made at build. Points for a lawyer: `docs/LEGAL-REVIEW.md`.

## Adding a game
1. **List it:** in `src/core/registry.js`, add `load: () => import('../games/<id>/index.js')` to the game's line. That creates its page, address and home-screen link.
2. **Build it:** copy the shape of `src/games/schulte-table/`: `logic.js` (rules, no page elements), `index.js` (exports `howArt(age)`, `start()` and, if the game has a choice such as board size, `variants(age)`; `start` returns `inProgress()`, `destroy()` and optionally `giveUp()`, which may show the answer), `style.css`. Use only the `random` passed to `start`, so the daily is the same for everyone. `giveUp()` returns false once the round is won. Keyboard shortcuts on `document` go through `gameMayTake(event, root)` (`src/core/dom.js`). `start` reports the end with `finish({ result, text, best })`; any score works.
3. **Text and test it:** add `name`, `title`, `description`, `how` (and `howYoung` for ages 5–8 if different) and its own texts under `games.<id>` in all 4 files in `src/i18n/`; add `tests/<id>.test.js`; add `scripts/play/<id>.js`, which plays one round in the browser check (`node scripts/check-app.js --only <id>` runs just that game).


## Status
Repo: https://github.com/opsbuilt/bistra (public, MIT; secret scanning and push protection on). Site: https://bistra.opsbuilt.workers.dev (hidden: noindex until `LIVE = true`)
- [x] Phase 0: Setup (2026-12-21)
- [x] Phase 1: Plan (2026-12-21; NAME-CHECK, WIREFRAMES, PLAN-v1, WORD-LISTS in `docs/`)
- [x] Phase 2: Skeleton and brand (+ Memory pairs) (2026-12-21)
- [x] Phase 3: Remaining 5 games (2026-12-22; testers still to come)
- [x] Phase 4: Engagement (2026-12-22)
- [x] Phase 5: Quality and security (2026-12-22)
- [x] Phase 6: Legal (2026-12-22)
- [ ] Phase 7: Publish ← in progress. Hidden launch done 2026-12-23 (live checks: 48 pages, 896 games, offline). Owner phone check passed. Left: `LIVE = true` once testers and native reviewers are done
- [ ] Phase 8: v2 backlog

Waiting on the owner:
- Before Phase 3: at least one child and one 65+ tester
- Hidden test link is live: https://bistra.opsbuilt.workers.dev; share it with testers and reviewers
- Before Phase 7: native reviewers for SL, PL and RO (games and legal texts); owner reads the English legal texts
