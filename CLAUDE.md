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
**Bistra** (working name): a free web app of daily puzzles for every age, from kids to seniors, in English, Slovene, Polish and Romanian. No ads, accounts, tracking or cookies; progress stays in the browser.

## Hard rules
- v1 = 6 games: Sudoku, Memory pairs, Word guess, Mental maths sprint, Schulte table, Sliding puzzle. Nothing more until live.
- Never claim health or cognitive benefits.
- Never copy the look, names or assets of existing games.
- Age bracket controls presentation; difficulty controls puzzle hardness. Keep them separate.
- Word lists: owner approves source and license before any import.
- Permissive library licenses only; ask before any copyleft. No external CDNs.
- Every string in translation files. No innerHTML with user content (profile names).

## Tech (planned)
Static site, no backend. Vite + plain JavaScript. Node 26. Tests with `node --test`. Hosting: Cloudflare Worker with static assets, same setup as the owner's Tiho project (`~\Projects\tiho`), which is also the reference for reusable patterns (registry, i18n, site check, license check, headers).

## Adding a game
To be documented as 3 steps in Phase 2, once the registry exists.

## Status
Repo: https://github.com/opsbuilt/bistra (private until Phase 7)
- [x] Phase 0: Setup (2026-12-21)
- [ ] Phase 1: Plan ← **documents done 2026-12-21, waiting for owner approval** (NAME-CHECK, WIREFRAMES, PLAN-v1, WORD-LISTS in `docs/`)
- [ ] Phase 2: Skeleton and brand (+ Memory pairs)
- [ ] Phase 3: Remaining 5 games
- [ ] Phase 4: Engagement
- [ ] Phase 5: Quality and security
- [ ] Phase 6: Legal
- [ ] Phase 7: Publish
- [ ] Phase 8: v2 backlog

Waiting on the owner:
- Now: Phase 1 decisions (open list in `DECISIONS.md`)
- Before the Phase 2 logo: trademark check in TMview (steps in `docs/NAME-CHECK.md`)
- Before Phase 3: at least one child and one 65+ tester
- After Phase 2: go-ahead for the hidden test link (ask first, it is reachable by anyone with the link)
- Before Phase 7: native reviewers for SL, PL and RO
