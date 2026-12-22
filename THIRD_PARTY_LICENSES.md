# Third-party licenses

Shipped with the site:

| What | Use | License | Source |
|---|---|---|---|
| Nunito (via @fontsource/nunito) | Headings | OFL-1.1 | https://github.com/googlefonts/nunito |
| Atkinson Hyperlegible Next (via @fontsource/atkinson-hyperlegible-next) | Text | OFL-1.1 | https://github.com/googlefonts/atkinson-hyperlegible-next |

Build tools, not shipped: Vite (MIT), opentype.js (MIT, draws the word in the logo). `npm run licenses` checks every shipped package. All pictures and icons are our own drawings.

Bistra's own code is under the MIT license (`LICENSE`). The full license texts are served with the site at `/licenses.txt` (made at build from `LICENSE`, the font licences and the word-list notes), and the Licences page lists every part.

## Word lists (Word guess)
The word lists in `src/games/word-guess/words/` come from SCOWL, Sloleks 3.1, sjp.pl and FrequencyWords. They are data under CC BY-SA 4.0, CC BY 4.0 and the SCOWL license, not under the MIT license of the code. Credits, sources and changes: `src/games/word-guess/words/LICENSE.md`.
