---
name: opinie-google
description: Read the current rating and number of Google reviews from the school's Google Maps profile and put them on every page. Use before every publication of the site (each commit or push that changes src/, whatever the change is), when the pre-push hook or tools/check.mjs says the reviews were not checked today, and when the user mentions "opinie Google", "liczba opinii" or "ocena w Google".
---

# opinie-google

Runs with every update of the site, before the commit, so the fresh number goes out together with the change being published. One reading a day is enough: if `sprawdzono` in `brief/opinie.json` is today, there is nothing to do.

## 1. Read the profile
Open the `wizytowka` address from `brief/opinie.json` in the built-in browser (no sign-in needed) and read the top of the panel, right under the name "OSK Tailor Nauka Jazdy Gdańsk":
- rating: `img "4,9-gwiazdkowy"` → `4,9`
- total: the `img "150 opinii"` right after it → `150`

Lower on the page are smaller numbers that look alike: "5-gwiazdkowy, 147 opinii" (only the five-star ones), "Więcej opinii (147)", and "7 opinii" next to a reviewer's name. The five star rows added up must give the total; use that to confirm the reading.

- A Google consent page first: choose "Odrzuć wszystko".
- The number comes from this profile only. Trustindex shows a different one, because it adds its own reviews to Google's.
- A drop, or a jump of more than 10 since the last reading: read it again, then tell the user both numbers and get a yes before step 2. Google does remove reviews, but a misread is just as likely.
- A CAPTCHA, or the profile will not open: ask the user to open the profile on their phone and give you the number and the rating. If they cannot, publish with the old numbers (`OPINIE_POMIN=1 git push`) and say in the report that the reviews were not checked.

## 2. Save it
```bash
node tools/opinie.mjs --ustaw 152 4,9
```
Run it also when nothing changed: it records today's date, which the pre-push hook looks for. It updates `brief/opinie.json`, every page, `llms.txt` and `brief/landing.md`, including the Polish endings (152 opinie, ze 152 opinii) and the month in brackets.

Done when it ends with `0 błędów, 0 ostrzeżeń`. A warning "narzędzie nie zna tego zapisu" means a new wording on a page: reword it to "… opinii w Google", or, when the number belongs to another company, add the page to `"pomijaj"` in `brief/opinie.json`.

## 3. Publish
The changed files go into the same commit as the rest of the update; the user already asked for this on every update, so it needs no separate OK. Leave `dateModified` alone: a new review count is not new content.

In the report add one line: "Opinie Google: 152 (było 150), ocena 4,9" or "Opinie Google: bez zmian, 150".
