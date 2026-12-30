---
name: zmiana-ceny
description: Change a price, an external fee or a promotion on the site so it is the same everywhere (pricing table, homepage, sums, Google structured data, llms.txt, brief). Use when the user says "zmień cenę", "nowa cena", "podwyżka", "kurs kosztuje teraz…", "nowa promocja", "koniec promocji", "zmiana opłat w PORD", or asks where a price appears.
---

# zmiana-ceny

Prices on this site are typed by hand (the pricing page no longer loads them from the office n8n sheet). The one source of truth is **`brief/ceny.json`**. `tools/ceny.mjs` checks that every amount on the site matches it; `tools/check.mjs`, `verify` and CI run that check, so a forgotten old price fails the build.

The user is not technical: talk in plain Polish, show amounts, never ask them to edit files.

## 1. Get the facts (never invent)
Ask only for what is missing, in one message:
- **Which price** (show the list from `brief/ceny.json`: kursy, jazdy dodatkowe, pozostałe opłaty, opłaty zewnętrzne) and **the new amount**.
- **From when** it applies (becomes `obowiazuje_od` and the "Obowiązuje od dnia …" line under the table).
- For a **promotion**: which course, discount in zł, end date, the condition (e.g. "teoria zdana w PORD w ciągu miesiąca"), whether it is limited (e.g. "10 miejsc"), whether it covers automat too. Promotions do not combine; only one at a time.
- External fees (badanie, zdjęcie, PORD, wydanie prawa jazdy) change rarely; if the user says PORD fees changed, confirm on pord.pl.

## 2. See every place first
```bash
node tools/ceny.mjs --gdzie <STARA_KWOTA>
```
lists every file:line with that amount, including pages that must **not** change (marked "pomijana strona": dated price reports and fines). `node tools/ceny.mjs --lista` shows every price mention on the site. Show the user a short summary ("4200 zł jest w 9 miejscach na 5 stronach").

## 3. Change the source, then the pages
1. `brief/ceny.json`: the new `cena`, and `obowiazuje_od` if the date changes.
2. Every place from step 2, keeping the surrounding wording. Typical places:
   - `src/cennik/index.html`: table row, caption "Obowiązuje od dnia DD.MM.RRRR", Offer JSON-LD at the top, promo card (#promocja).
   - `src/index.html`: price box (`.price`), costs list and **"Razem"** (= kurs standardowy + all external fees, recompute), FAQ answer twice (visible `<details>` and FAQPage JSON-LD), Offer JSON-LD, `priceRange`, promo callout.
   - `src/nauka-jazdy-gdansk-wrzeszcz/index.html`: checklist, FAQ (visible + JSON-LD), Offers.
   - `src/zapisy/index.html`: costs and course price.
   - `src/llms.txt` (English, "PLN") and `brief/landing.md` (Price / offer, LLMS_SUMMARY, FAQ section).
   - Any other page step 2 found (new pages are checked automatically).
3. **Never change** pages listed in `"pomijaj"` in `brief/ceny.json` (quarterly price reports show prices on a past date; fines posts). A new price report is a new post (blog-post skill), not an edit.
4. Amounts derived from others are checked by the tool: promo price = course − discount, "Razem" = course + fees.

## 4. Promotions
- **Start**: fill `promocja` in `brief/ceny.json` (`aktywna: true`, `dotyczy`, `rabat`, `do`, `warunek`, `nazwa`). On the site: the card on `/cennik/#promocja` (text with the condition and the end date written out), the homepage callout under the price, the yellow `promo-bar` at the top of every page (`grep -rl 'class="promo-bar"' src`), and an extra Offer with `price`, `priceValidUntil` (= `do`), `description` (condition) in the JSON-LD of `/` and `/cennik/`, and the promotion choice in the calculator on `/`, `/cennik/` and `/zapisy/` (`calc-promo`, `data-promo-do` = `do`).
  - Everything about the promotion must be in one of the marked parts (`promo-bar`, `promo-section`, `promo-callout`, `calc-promo`) or an Offer with `priceValidUntil`. A sentence about it inside other text goes into `<span class="promo-only">…</span>`, so that the text still reads well without it. `tools/ceny.mjs` fails when a promotion price or a link to `#promocja` stands outside them.
  - The parts of an earlier promotion may still be in `src/`, hidden: fill them in instead of adding new ones.
- **End**: happens by itself. The day after `do` the site is built without the parts above (`tools/promo.mjs`), and `.github/workflows/scheduled-changes.yml` publishes it that morning, about 7:30 Polish time; the calculator stops counting the promotion at midnight. Nothing has to be removed from `src/`.
- **End earlier** (the places ran out): `"aktywna": false`, then publish. **Extend**: the new date in `do`, `priceValidUntil`, `data-promo-do` and the texts (`tools/ceny.mjs` lists what disagrees), then publish.
- See the site without the promotion before that day: `SITE_TODAY=<day after do> node tools/build.mjs`; run `node tools/build.mjs` afterwards. `node tools/schedule.mjs list` shows the last day.

## 5. Check
```bash
node tools/ceny.mjs
```
must show `0 błędów`. Then `node tools/verify.mjs`, and the preview (`.claude/launch.json` → `site`) of `/cennik/` and `/` at 375 px and desktop: the price, the table and the promo card look right.

## 6. Publish and outside the site
- Publish as in the `publish` skill (commit in Polish describing the price change, push, `gh run watch -i 30`), then check `https://osktailor.pl/cennik/` shows the new price.
- Remind the user, in one line, of places outside the site that Claude cannot change: Google Business Profile, trojmiasto.pl, Facebook/Instagram posts, printed materials, the office's own n8n sheet if they still use it.
