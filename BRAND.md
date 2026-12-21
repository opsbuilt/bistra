# Brand: Bistra

Status: owner's spec, not built yet. Becomes design tokens (CSS variables) in Phase 2.

## Personality
Bright, warm, encouraging, clear. Playful but never childish; respectful to seniors.

## Logo
Rounded-square 3×3 grid; one cell holds a small four-point spark (the "aha" moment). Wordmark "bistra" in lowercase, Nunito 800. Deliver: SVG primary, reversed, app icon, favicon, PWA icons.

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
- Adjusted shades: to be proposed to the owner in Phase 2.

## Type
Nunito (headings, 700/800) + Atkinson Hyperlegible Next (body/UI). Self-hosted, OFL. Glyph coverage to verify in Phase 2: č š ž ć đ ą ę ł ń ó ś ź ż ă â î ș ț (comma-below, not cedilla). If any are missing, propose an alternative.

## Shapes and motion
Generous radius (20–28px), big tap targets, soft shadows, friendly micro-animations (respect prefers-reduced-motion). No gradients as decoration, no emoji in the UI.

## Voice
Encouraging, short, never patronising. "Nice. 3 days in a row." not "AMAZING!!!". Errors are gentle hints, never "Wrong!". No health or cognitive claims.
