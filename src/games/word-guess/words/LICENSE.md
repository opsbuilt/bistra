# Word lists: sources and licenses

The files in this folder are data, not code. They are **not** covered by the MIT license of Bistra's code.
They were made by `scripts/build-words.js` from the sources below (downloaded 2026-12-22). Our changes:
only words of 4 to 6 letters; hidden answers chosen by frequency, without names, abbreviations,
function words or the words in `scripts/words/blocked.json` and `scripts/words/skip.json`.

| Files | Made from | License |
|---|---|---|
| `en-4.txt`, `en-5.txt`, `en-6.txt` | SCOWL, en_US large dictionary 2026.02.25, Kevin Atkinson, http://wordlist.aspell.net, forms expanded from its affix rules | SCOWL license, see `SCOWL-COPYRIGHT.txt` |
| `en.json` | the files above, ordered by FrequencyWords (Hermit Dave, https://github.com/hermitdave/FrequencyWords) | CC BY-SA 4.0 |
| `sl-*.txt`, `sl.json` | Sloleks 3.1, Čibej et al., CLARIN.SI, http://hdl.handle.net/11356/2080 (forms, base forms and Gigafida frequencies) | CC BY-SA 4.0 |
| `pl-*.txt` | sjp.pl word-game list (Słownik do gier), 2026-12-04, https://sjp.pl | CC BY 4.0 |
| `pl.json` | the files above, base forms only (sjp.pl forms dictionary, Słownik odmian, 2026-12-04, CC BY 4.0), ordered by FrequencyWords | CC BY-SA 4.0 |
| `ro-*.txt`, `ro.json` | FrequencyWords (Romanian), Hermit Dave; kept only if the rospell spell checker knows the word. Nothing from rospell is included | CC BY-SA 4.0 |

Licenses: CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/ · CC BY 4.0 https://creativecommons.org/licenses/by/4.0/

Our changes to these lists are shared under the same licenses. The Slovene, Polish and Romanian lists have not
yet been checked by native speakers.
