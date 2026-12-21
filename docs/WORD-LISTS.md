# Word list candidates for Word guess (2026-12-21)

**Nothing has been imported.** The owner approves sources before any import. Not legal advice.

Two things are needed per language: a **valid-word list** (is this a real word?) and a **frequency list** (is it common enough for this age and difficulty?). The hidden answers are then a short list checked by a native reviewer.

| Language | Source | License (as stated by the source) | Flag |
|---|---|---|---|
| EN | SCOWL | MIT-like, mostly public domain | None; keep the copyright notice |
| PL | sjp.pl spelling dictionary, 2026-03-01 | Choice of GPL 2, LGPL 2.1, MPL 1.1, Apache 2.0 or **CC BY 4.0** | None if we choose CC BY 4.0; credit sjp.pl |
| PL, for games | sjp.pl word-game list ("Słownik do gier"), 2026-12-04 | Choice of GPL 2 or **CC BY 4.0** | None if we choose CC BY 4.0; credit sjp.pl. Newer, and made for word games |
| SL | Sloleks 3.1 (CLARIN.SI) | **CC BY-SA 4.0** | **Share-alike.** Avoid versions 1.2 and 2.0: non-commercial terms are stated for them |
| RO | rospell | GPL 2.0 / LGPL 2.1 / **MPL 1.1**, our choice | **Copyleft**, file-level under MPL |
| RO, alternative | Lista Oficială de Cuvinte, offered for download by dexonline | dexonline's definitions are GPL 2+; the terms for this list are unclear | **Do not use without written permission.** dexonline forbids automated extraction |
| All: frequency | FrequencyWords (from film subtitles) | Content **CC BY-SA 4.0** | **Share-alike** |
| All: frequency, alternative | wordfreq | Data CC BY-SA 4.0 | **Share-alike**; covers SL, PL and RO |

## What share-alike means here
The word files we derive must be published under the same license, with credit and a note of our changes. Kept as separate data files with their own license notice, this should not affect the MIT license on our own code. That boundary is worth one question to a professional in Phase 6.

## Recommendation
EN: SCOWL. PL: the sjp.pl word-game list under CC BY 4.0. SL: Sloleks 3.1. RO: words from FrequencyWords, with rospell used only as a spell-check tool and not shipped, so two copyleft licenses are not mixed in one file. Frequency: FrequencyWords. The SL, RO and frequency sources are copyleft, so they need the owner's explicit yes.

## Romanian needs extra care
In a sample of 5,254 five-letter words from the Romanian frequency list, 128 used the wrong cedilla letters (ş, ţ) and only 62 the correct ș, ț. Subtitles also often leave diacritics out. We normalise the letters, then keep only words found in rospell.

## Safety
Subtitle lists contain swear words. Every hidden answer comes from the reviewed short list, never straight from the raw list.
