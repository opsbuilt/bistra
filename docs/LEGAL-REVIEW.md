# Legal: points for a professional to check

Written by Claude in Phase 6 (2026-12-22). Not legal advice. The texts are at `/privacy/`, `/terms/` and `/licenses/`
(source: `legal` in `src/i18n/*.json`); English applies, the other languages are translations.

| # | Point | Our position | Risk if wrong |
|---|---|---|---|
| 1 | Saving data on the device without asking (ePrivacy Directive, Art. 5(3)) | Strictly needed for a service the person asked for (remembering their players and progress, offline use), so no consent banner | Low: a consent banner would be needed |
| 2 | Children (GDPR Art. 8) | We process no personal data about players; names stay on the device. Nothing to consent to | Low |
| 3 | Imprint (e-commerce rules, e.g. Slovenia's ZEPT, Germany's DDG §5) | A free, ad-free site run as a hobby names only a handle and an email | Medium: some countries want a name and postal address, even for free sites |
| 4 | Controller identity in the privacy page (GDPR Art. 13(1)(a)) | Handle and email only | Medium: the same question as point 3 |
| 5 | Hosting by Cloudflare | Legitimate interest (Art. 6(1)(f)); Cloudflare's data processing terms apply to the account; transfers outside the EU under Cloudflare's safeguards | Low: check the data processing addendum is accepted in the Cloudflare account before launch |
| 6 | Liability in the terms | Excluded except where the law forbids (intent, gross negligence, consumer rights) | Low |
| 7 | Governing law and court | Not stated | Low: consumers keep the law of their own country anyway |
| 8 | Word lists (CC BY-SA 4.0, CC BY 4.0, SCOWL) | Credit, licence link and changes are named on `/licenses/`; full texts at `/licenses.txt`; our edited lists under the same licences | Low |
| 9 | Name "Bistra" | No trademark search beyond `docs/NAME-CHECK.md` | Medium: a search before any paid promotion |
| 10 | Accessibility rules (European Accessibility Act) | Does not apply to a free, non-commercial site; we follow WCAG 2.2 AA anyway | Low |

Before launch (Phase 7): owner reviews the English texts; native speakers review SL, PL and RO; the contact
mailbox (`CONTACT_EMAIL` in `config/site.js`) is read. The build refuses to make a live site without a valid contact address.
