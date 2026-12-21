# Product brief: Bistra

The owner's full brief. `CLAUDE.md` holds the working rules and the current status. Changes to this brief are logged in `DECISIONS.md`.

## Product
Bistra ("sharp, clear-minded" in Slovene; "bystra" in Polish) is a free web app of daily puzzles and brain-teaser games for every age, from kids to seniors.
- Tagline: "Daily puzzles for a sharp mind." Native, natural versions in SL, PL and RO, not literal translations.
- Free, no ads, no accounts, no tracking, no cookies. All progress is saved in the browser only.
- Marketing rule: never claim health or cognitive benefits ("prevents dementia", "makes you smarter"). Position it as fun, daily, for every age.
- Languages from v1: English, Slovene, Polish, Romanian. Auto-detect the browser language, with a manual switch.
- Do not copy the look, names or assets of existing games (no Wordle-style green/yellow tiles, no trademarked names like Wordle, KenKen, Tetris, SET).

Brand: see `BRAND.md`.

## Players: age bracket is not difficulty
Age bracket (chosen on first visit, changeable anytime) controls presentation:
- **Kids 5–8:** pictures/colours instead of numbers or letters where possible, no timers, very large targets, read-aloud option for instructions (browser speech), only games that suit pre-readers.
- **Kids 9–12:** simpler words/numbers, optional timers.
- **Teens & adults:** standard.
- **Seniors 65+:** large text (base 20px+), high contrast, no time pressure by default, minimal navigation, clear "how to play" on every game.

Difficulty (Easy / Medium / Hard / Expert) controls puzzle hardness, plus adaptive difficulty: 3 wins in a row nudges up, 2 losses nudge down (shown gently, manual override allowed).

Profiles: up to 4 local player profiles on one device (name + avatar from a set of simple shapes; no personal data), so a family can share a tablet.

## v1 games (6, nothing more until live)
1. **Sudoku:** 4×4 (kids, with pictures option), 6×6, 9×9. Generator guarantees a unique solution. Difficulty by solving technique needed, not just number of givens. Pencil marks, undo, hints.
2. **Memory pairs:** grid size by difficulty; picture sets for kids.
3. **Word guess:** guess a hidden word in limited tries, own visual style (not Wordle's). Word lists for EN, SL, PL, RO with correct diacritics; length and word frequency by age/difficulty. Word list sources must have a license that allows this use: list candidates with licenses for owner approval before importing (flag GPL/LGPL/MPL/CC BY-SA and the attribution they need).
4. **Mental maths sprint:** addition up to percentages by bracket; no timer for kids 5–8 or seniors unless chosen.
5. **Schulte table:** find numbers (or letters/colours for small kids) in order; sizes 3×3 to 7×7.
6. **Sliding puzzle:** 3×3 to 5×5, numbers or a picture; always solvable.

Each game: how-to-play, restart, pause, accessible keyboard and touch controls, works at phone width.

## Engagement
- Daily puzzle per game (the same for everyone in the same age group that day, seeded by date), daily streak, personal bests, simple stats per profile. All local.
- "Today" home screen: 3 suggested games for this profile + the streak.
- No leaderboards, no notifications in v1.

## Architecture
- Static site, no backend, no database; Vite + plain JavaScript unless there is a reason to recommend otherwise.
- Game registry (id, name per language, skill, age brackets, difficulties); each game in its own module; adding a game is a documented 3-step process.
- i18n from day one: every string in translation files (en, sl, pl, ro). Plural rules (Slovene dual, Polish/Romanian plurals) via Intl.PluralRules.
- Each game has its own URL, title and meta description per language (hreflang tags).
- Installable PWA, works offline.
- npm-installed, bundled libraries only, no external CDNs; permissive licenses only, listed in THIRD_PARTY_LICENSES.md; ask before any copyleft.
- Unit tests for the puzzle generators (Sudoku uniqueness, sliding-puzzle solvability, daily seed determinism).

## Phases (each ends with a status report and owner approval)
- **Phase 0, Setup:** new folder, GitHub repo "bistra" via gh, initial commit.
- **Phase 1, Plan:** check domain options (.app, .games, .eu) and name clashes with existing puzzle/brain apps (tell the owner how to confirm); text wireframes for first-run (language → age bracket → profile), Today screen, game screen; game build order.
- **Phase 2, Skeleton and brand:** tokens, logo/icons, BRAND.md, i18n, profiles, age/difficulty settings, routing, registry, one game end to end as the template (Memory pairs).
- **Phase 3, Games:** the remaining 5, one at a time; test each in all 4 age brackets, desktop and phone, and all 4 languages; commit and push after each.
- **Phase 4, Engagement:** daily puzzles, streaks, stats, Today screen, PWA/offline, SEO.
- **Phase 5, Quality and security:** Content Security Policy, no innerHTML with user content (profile names!), accessibility audit (keyboard, screen reader labels, contrast, reduced motion), npm audit, Dependabot and secret scanning, tests passing, a code review with fixes.
- **Phase 6, Legal (EU):** short privacy page in 4 languages (no data collected; profiles stay on the device; suitable for children because nothing is collected: confirm), terms, MIT license for own code, third-party and word-list attributions. Flag anything a professional should check.
- **Phase 7, Publish:** Cloudflare (same setup as Tiho), auto-deploy from GitHub; custom domain only after the owner approves the cost. Give the owner the live link.
- **Phase 8, v2 backlog:** Nonograms, N-back, Make 24, Tower of Hanoi, Stroop test, pipe-connect, more word games (anagrams, word search), optional family challenge links.
