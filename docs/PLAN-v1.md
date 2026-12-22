# Build plan v1

## Game order
| Order | Game | Skill | Why here | Main risk |
|---|---|---|---|---|
| Phase 2 | Memory pairs | Memory | Template: simple rules, works for every age | Pictures must be distinguishable without colour |
| 3.1 | Schulte table | Attention | Smallest game; proves the template can be reused | Kids need a visible "find this next" strip |
| 3.2 | Sliding puzzle | Spatial | Same grid, adds keyboard and swipe | Unsolvable shuffles; tested |
| 3.3 | Mental maths sprint | Maths | Adds number entry and the optional timer | Number formats differ per language |
| 3.4 | Sudoku | Logic | Largest logic piece; the shell is stable by then | Rating difficulty by technique; generating fast enough on old phones |
| 3.5 | Word guess | Words | Needs word lists, licenses and reviewers | Quality of SL, PL and RO words |

Word guess is last to give reviewers time. Preparing the lists starts right after Phase 2, in parallel.

## Which games suit kids 5-8
| Game | Kids 5-8 version |
|---|---|
| Memory pairs | Yes: pictures, 6 to 12 cards |
| Schulte table | Yes: 3x3, find pictures in the order shown |
| Sliding puzzle | Yes: 3x3 picture, shuffled only a few moves |
| Mental maths | Yes: count and add pictures, choose from 3 answers |
| Sudoku | Yes: 4x4 with pictures |
| Word guess | **No**, hidden for this group: it needs reading and spelling |

## Rules that fill gaps in the brief (confirmed by the owner, DECISIONS #17)
1. **Daily puzzle:** the same for everyone **in the same age group**, at a fixed difficulty. One puzzle for all ages can't suit both a 6-year-old and an adult. Word guess also differs by language. Adaptive difficulty applies to free play only.
2. **Day change:** midnight on the player's device.
3. **Streak:** finishing any one daily puzzle counts, whatever the result.
4. **Win and loss for adaptive difficulty:** Word guess: guessed or not. Maths: at least 80% right or under 50%. Memory, Schulte, Sliding: a target number of moves or mistakes, never time for kids 5-8 and 65+. Sudoku: solved without hints is a win. Giving up is a loss; just leaving is neither.
5. **Kids 5-8:** the difficulty nudge is applied without mentioning losses.

## Technical risks
| Risk | Level | Plan |
|---|---|---|
| Safari can clear a website's saved data after about 7 days without a visit | **High** for streaks | Suggest "Add to Home Screen" on iPhone; say so honestly in Settings. Export/import of progress is a v2 candidate |
| No Slovene (or other) voice on some devices | Medium | Show read-aloud only when a voice exists; pictures must work without sound |
| Four languages for every text | Medium | A test fails if any language misses a text (exists in Tiho) |
| A changed word list or generator changes old daily puzzles | Low | Version the daily seed; switch only at a day change |

## Reuse from Tiho
- **Nearly as is:** i18n with plural forms, page builder with a URL per language, safe page-element helper (no innerHTML), theme switch, service worker, security headers, icon builder, site check, license check, translation test, Cloudflare setup.
- **Adapt:** registry (tools become games: skill, age groups, difficulties); styles (structure only, new look).
- **New:** profiles, age groups, difficulty and adaptation, seeded random numbers, daily puzzles, streaks and stats, the shared game shell.
- Both projects are the owner's, so there is no license issue.

## Word lists
See `WORD-LISTS.md`. Decision needed before Phase 3.5 preparation starts.
