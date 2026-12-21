# Brand: Bistra

Status: colours and type are built (`src/styles/tokens.css`). Logo and icons are built too (`src/brand/symbol.js`, files in `public/brand` and `public/icons`).

## Personality
Bright, warm, encouraging, clear. Playful but never childish; respectful to seniors.

## Logo
Rounded-square 3×3 grid; one cell holds a small four-point spark (the "aha" moment). Wordmark "bistra" in lowercase, Nunito 800. Files: `bistra-logo.svg` (light backgrounds), `bistra-logo-reversed.svg` (Ink backgrounds), `bistra-symbol.svg`, favicon, app icons 192, 512, maskable 512 and Apple 180. After a change: `npm run build`, then `npm run icons`.

## Colours
Text needs a contrast ratio of 4.5:1 (WCAG AA), or 3:1 for large text and icons. Calculated 2026-12-21:

| Token | Hex | Use | On White | On Paper | Normal text on White and Paper? |
|---|---|---|---|---|---|
| Ink | #1E2A5A | text, primary buttons | 13.69 | 12.79 | Yes |
| Paper | #FAF7F0 | background | – | – | – |
| White | #FFFFFF | cards | – | – | – |
| Spark | #F2B705 | logo spark, highlights, celebrations | 1.82 | 1.70 | Never |
| Logic | #2F6FD6 | skill | 4.81 | 4.50 | White yes, Paper borderline |
| Memory | #E0603F | skill | 3.55 | 3.32 | No, needs darker text shade |
| Words | #7A4FD0 | skill | 5.45 | 5.09 | Yes |
| Maths | #D98E04 | skill | 2.68 | 2.51 | No, also too light for icons |
| Spatial | #1E9E8A | skill | 3.33 | 3.11 | No, needs darker text shade |
| Attention | #D14D8B | skill | 4.08 | 3.81 | No, needs darker text shade |
| Success | #2E7D4F | feedback | 5.05 | 4.72 | Yes |
| Error | #B3261E | feedback | 6.54 | 6.11 | Yes |

- Skill colours are always paired with an icon, never colour alone.
- Dark theme: Ink background, Paper text. Words, Logic, Success and Error are below 3:1 on Ink, so they need lighter shades there.

### Adjusted shades (approved 2026-12-21)
Same hues, made darker on light and lighter on dark until text is readable. Lowest contrast: 4.8:1, checked by `tests/contrast.test.js`.

| Token | Spec | Light theme | Dark theme |
|---|---|---|---|
| Logic | #2F6FD6 | #2D69CB | #88ADE8 |
| Memory | #E0603F | #B34D32 | #EB9680 |
| Words | #7A4FD0 | unchanged | #B7A0E6 |
| Maths | #D98E04 | #966203 | #DF9F2A |
| Spatial | #1E9E8A | #177B6C | #62BBAD |
| Attention | #D14D8B | #B64379 | #E394B9 |
| Success | #2E7D4F | #2D7B4D | #88B59B |
| Error | #B3261E | unchanged | #DC9B98 |

Dark theme cards: #2A3870, slightly lighter than the Ink background.

## Type
Nunito (headings, 700/800) + Atkinson Hyperlegible Next (body/UI). Self-hosted, OFL. Both have every letter needed: č š ž ć đ ą ę ł ń ó ś ź ż ă â î ș ț (comma-below). Checked by `tests/fonts.test.js`.

## Shapes and motion
Generous radius (20–28px), big tap targets, soft shadows, friendly micro-animations (respect prefers-reduced-motion). No gradients as decoration, no emoji in the UI.

## Voice
Encouraging, short, never patronising. "Nice. 3 days in a row." not "AMAZING!!!". Errors are gentle hints, never "Wrong!". No health or cognitive claims.
