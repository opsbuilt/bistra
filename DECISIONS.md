# Decisions

| # | Date | Decision | Why |
|---|------|----------|-----|
| 1 | 2026-12-21 | Separate project and repo, not part of Tiho or trip-splitter | Different product and audience |
| 2 | 2026-12-21 | "Bistra" is a working name until the Phase 1 clash check | Renaming is cheap before the logo exists |
| 3 | 2026-12-21 | Repo private until Phase 7 | Same as Tiho; public or not is decided at launch (free secret scanning needs a public repo) |
| 4 | 2026-12-21 | Static site, Vite + plain JavaScript, no backend | Owner's brief; same as Tiho, so patterns can be reused |
| 5 | 2026-12-21 | v1 is 6 games in 4 languages, nothing more until live | Owner's brief |
| 6 | 2026-12-21 | One native reviewer each for SL, PL and RO, word lists included; a language without one by Phase 7 launches later | Odd or rude words must not reach children. Reviewer names stay out of this repo |
| 7 | 2026-12-21 | At least one child and one person over 65 as testers, found before Phase 3 | Function can be checked by Claude; whether they understand it cannot |
| 8 | 2026-12-21 | Test link after Phase 2: free workers.dev address, hidden from search engines | Testers need something to open. Ask the owner again before switching it on |
| 9 | 2026-12-21 | Keep the name "Bistra", if the owner's TMview search is clean. No logo before that | Closest clash is a small Slovak app, "Bystrá hlava" (`docs/NAME-CHECK.md`) |
| 10 | 2026-12-21 | No domain bought now; bistra.games is the one to aim for | Launch works on the free workers.dev address; cost is decided in Phase 7 |
| 11 | 2026-12-21 | Wireframes approved as in `docs/WIREFRAMES.md`. Order: Memory pairs, Schulte table, Sliding puzzle, Mental maths, Sudoku, Word guess. Word guess is hidden for ages 5-8 | Simple games prove the template first; word lists get the most time |
| 12 | 2026-12-21 | Daily puzzle is the same for everyone in one age group, not across all ages (changes the brief) | One puzzle can't suit both a 6-year-old and an adult |
| 13 | 2026-12-21 | Word-list sources approved as recommended in `docs/WORD-LISTS.md`, including CC BY-SA for SL, RO and frequency data | Our edited lists are published under the same license, separate from the MIT code |
| 14 | 2026-12-21 | Phase 2 approved and built, except logo and icons | They wait for the trademark check (#9) |
| 15 | 2026-12-21 | Adjusted colour shades approved, as in `BRAND.md` | The original skill colours were too pale to read as text |
| 16 | 2026-12-21 | The name is "Bistra", final. The owner did the trademark search and reported no match | Clears the way for the logo. A screening, not legal clearance |
| 17 | 2026-12-22 | PLAN-v1 gap rules confirmed: daily puzzle the same per age group at a fixed difficulty; day changes at midnight on the device; any finished daily puzzle keeps the streak; win/loss rules per game; giving up is a loss, leaving is neither; kids 5-8 get the difficulty nudge without mention of losses | Basis for Phase 4 |
| 18 | 2026-12-22 | Phase 4 approved as proposed: daily level Easy for ages 5-12, Medium for adults and 65+ | Fixed level keeps the daily the same for the whole age group |
| 19 | 2026-12-22 | Phase 5 approved; Dependabot alerts on, monthly grouped update proposals. GitHub secret scanning waits until the repository is public (paid for private ones); a local history scan covers it until then | Free options only |
| 20 | 2026-12-22 | Phase 6 approved. Public contact for Bistra and other opsbuilt projects: opsbuilt26@gmail.com. Own code under MIT as opsbuilt | Owner's choice |
| 21 | 2026-12-23 | Phase 7 approved: hidden launch on the free bistra.opsbuilt.workers.dev (search engines kept away until testers and native reviewers are done); repo public under MIT with secret scanning and push protection | Owner's choice |

## Working assumptions
Phase 2 choices by Claude, open to change:
- Memory pairs: 12, 16, 20 or 24 cards by difficulty (ages 5-8: 6, 8, 12, 12). Expert uses pictures that look alike.
- A good game is at most 2 moves per pair, a weak one more than 3; time never counts. An average game breaks a winning row.
- Read-aloud appears only if the device has its own voice for the language.
- A visitor with a shared game link plays at once with standard settings; nothing is saved for them.
Phase 3 choices by Claude, open to change:
- Schulte table: 4×4 to 7×7 numbers; ages 5-8: 9 to 16 pictures. Rated by mistakes; best time only for a round without a mistake.
- Sliding puzzle: numbers or one of three own pictures. Ages 5-8 get a 3×3 picture mixed by 4 to 24 moves; Medium (others) by 40 moves; the rest fully mixed, always solvable.
- Mental maths: 10 questions a round; 8 right wins, under 5 loses. Percentages only on Expert for adults and 65+.
- Sudoku: difficulty = hardest technique needed (Easy/Medium singles, Hard locked candidates and pairs, Expert hidden pairs, triples, X-wing). Rare hard puzzles come from a checked bank of 380, reshuffled on each game. Clashes are shown to all; ages 5-8 also see wrong entries at once. A hint makes the round neither win nor loss.
- Word guess: 6 tries; Easy 4 letters, Medium and Hard 5 (Hard less common words), Expert 6. Own look: round letter beads marked ● right place, ○ elsewhere, crossed out = not in the word. Unknown words do not use a try. Answers: common base forms only; SL/PL/RO show "not yet checked by a native speaker".
- Word lists: English guesses from SCOWL's ready en_US large dictionary (SCOWL's newest lists need Python to build). Romanian guesses are only words in FrequencyWords that rospell knows, so no rospell data ships. Polish answers are base forms from the sjp.pl forms dictionary (approved 2026-12-22, CC BY 4.0), without loanwords like shake or okay.
Phase 4 choices by Claude, open to change:
- The daily is the game page with `?daily`: the age group's default board (e.g. 9×9 Sudoku for adults), no level or size choice, played once. It counts towards rounds played and best scores but never moves the free-play level.
- Today screen: streak card, "n of 6 done today", three suggested dailies from different skills (same three all day, done ones replaced), then all games; stats at `#stats`.
- Give up asks first; Sudoku, Sliding puzzle and Memory pairs show the solved board for a moment, Word guess names the word. Result heading stays neutral ("Here's the answer"), also for kids.
- Offline: shared files and English pages are saved on the first visit (about 256 KB); another language when used (about 64 KB); a language's Word guess lists when the game is first opened (up to about 730 KB for Polish).
- Share image: logo and the six skill icons, no words, one image for all languages.
Phase 5 choices by Claude, open to change:
- Player names: 16 visible characters (an emoji counts as one), control and direction characters removed, shown inside invisible direction marks so a right-to-left name does not reorder the sentence. Long names may wrap anywhere.
- Accessibility rules are our own, in the browser check (no axe-core: its license is MPL, a copyleft one). A by-hand screen reader pass is still to do with real users.
- Dark theme: the selected Sudoku cell is a paler yellow (22%) so its number stays readable.
- A slow phone means a processor 6 times slower than this computer; every game must be ready within 3 seconds at its hardest level.
Phase 6 choices by Claude, open to change:
- Legal texts follow Tiho's: short, plain, English applies, translations say so. No governing-law clause (consumers keep their own law).
- "Delete everything on this device" in Settings removes saved data, the offline copy and the service worker, after asking.
- Legal pages are public and in the sitemap; full licence texts in one file, `/licenses.txt`.
- Open legal questions for a professional: `docs/LEGAL-REVIEW.md` (imprint and controller identity are the main ones).
