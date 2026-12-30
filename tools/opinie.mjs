#!/usr/bin/env node
// Google rating and number of reviews on the site. One source of truth: brief/opinie.json.
// The number is read from the Google Maps profile by Claude (skill opinie-google); this tool writes it everywhere.
// Usage:
//   node tools/opinie.mjs                    check that every page shows the numbers from brief/opinie.json (exit 1 on errors)
//   node tools/opinie.mjs --ustaw 152 4,9    save today's reading and put it on every page
//   node tools/opinie.mjs --przed-push       exit 1 when src/ changed but Google was not checked today (pre-push hook)
// The check is also run by tools/check.mjs, so verify and CI fail when the pages disagree.
import { existsSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, SRC, walk, rel, read, liveCommit, changedFiles } from './lib.mjs';

const SOURCE = join(ROOT, 'brief/opinie.json');
const BRIEF = join(ROOT, 'brief/landing.md');
const MONTHS_PL = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SP = '(?: |\\u00a0|&nbsp;)';

const today = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD, local time
const loadReviews = () => JSON.parse(read(SOURCE));

/** 1 opinia, 152 opinie, 150 opinii, 112 opinii */
function noun(n) {
  if (n === 1) return 'opinia';
  const few = n % 10 >= 2 && n % 10 <= 4;
  const teen = n % 100 >= 12 && n % 100 <= 14;
  return few && !teen ? 'opinie' : 'opinii';
}
/** "ze 150 opinii" (ze stu…), but "z 210 opinii" (z dwustu…) */
const preposition = (n) => (n >= 100 && n < 200 ? 'ze' : 'z');

/** Every wording that carries the rating or the number, with what it should say now. */
function phrases({ liczba, ocena, sprawdzono }) {
  const [year, month, day] = sprawdzono.split('-').map(Number);
  const pl = `${MONTHS_PL[month - 1]} ${year}`;
  const en = `${MONTHS_EN[month - 1]} ${year}`;
  const dot = ocena.replace(',', '.');
  return [
    // "152 opinie w Google", "ze 152 opinii w Google (grudzień 2026)"
    [new RegExp(`(?<!\\p{L})((?:ze?|na podstawie)${SP})?\\d+(${SP})opini\\p{L}+(${SP}(?:w${SP})?Google)(${SP}\\(\\p{L}+ \\d{4}\\))?`, 'gu'),
      (_, prep, gap, google, date) => {
        const count = prep ? `${prep.replace(/^ze?/, preposition(liczba))}${liczba}${gap}opinii` : `${liczba}${gap}${noun(liczba)}`;
        return `${count}${google}${date ? ` (${pl})` : ''}`;
      }],
    // "średnią ocen 4,9", "średnią 4,9 ze 150 opinii"
    [/(średni\p{L}* ocen )\d,\d/gu, `$1${ocena}`],
    [new RegExp(`\\d,\\d(?=${SP}ze?${SP}\\d+${SP}opini)`, 'g'), ocena],
    [/\d,\d( ★)/g, `${ocena}$1`],
    [/(<span class="score">)\d,\d/g, `$1${ocena}`],
    // llms.txt, brief/landing.md
    [/Google rating \d\.\d \(\d+ reviews, \w+ \d{4}\)/g, `Google rating ${dot} (${liczba} reviews, ${en})`],
    [/Google rating \d\.\d, \d+ reviews \(Google Maps profile, \d+ \w+ \d{4}\)/g, `Google rating ${dot}, ${liczba} reviews (Google Maps profile, ${day} ${en})`],
  ];
}

const render = (text, reviews) => phrases(reviews).reduce((t, [re, to]) => t.replace(re, to), text);
const withoutKnown = (text, reviews) => phrases(reviews).reduce((t, [re]) => t.replace(re, ''), text);

function filesWithReviews(dir, reviews) {
  const skip = new Set(Object.keys(reviews.pomijaj || {}));
  const files = walk(dir).filter((p) => /\.(html|txt)$/.test(p)).map((p) => ({ p, r: rel(p, dir) })).filter(({ r }) => !skip.has(r));
  if (existsSync(BRIEF)) files.push({ p: BRIEF, r: '../brief/landing.md' });
  return files;
}

/** Errors and warnings for check.mjs. dir is src/ or _site/. */
export function checkReviews(dir = SRC) {
  const errors = [];
  const warnings = [];
  if (!existsSync(SOURCE)) return { errors, warnings };
  const reviews = loadReviews();
  for (const { p, r } of filesWithReviews(dir, reviews)) {
    const text = read(p);
    const want = render(text, reviews).split('\n');
    text.split('\n').forEach((line, i) => {
      if (line !== want[i]) errors.push(`${r}:${i + 1}: ocena lub liczba opinii Google inna niż w brief/opinie.json (ocena ${reviews.ocena}, liczba ${reviews.liczba}). Popraw: skill opinie-google.`);
    });
    withoutKnown(text, reviews).split('\n').forEach((line, i) => {
      const other = line.match(/\d+(?: |\u00a0|&nbsp;)(?:opini\p{L}+|reviews)/u);
      if (other) warnings.push(`${r}:${i + 1}: „${other[0]}”: narzędzie nie zna tego zapisu i samo go nie zaktualizuje (tools/opinie.mjs, phrases)`);
    });
  }
  // CI cannot open Google, so only remind on the computer where the site is edited.
  if (!process.env.CI && reviews.sprawdzono !== today()) {
    warnings.push(`liczba opinii Google sprawdzona ostatnio ${reviews.sprawdzono}; przed publikacją strony sprawdź ją dziś (skill opinie-google)`);
  }
  return { errors, warnings };
}

function setReviews(countArg, ratingArg) {
  const liczba = Number(countArg);
  const ocena = String(ratingArg || '').replace('.', ',');
  if (!Number.isInteger(liczba) || liczba < 1 || !/^([1-4],\d|5,0)$/.test(ocena)) {
    console.error('Użycie: node tools/opinie.mjs --ustaw <liczba opinii> <ocena>, np. --ustaw 152 4,9');
    process.exit(1);
  }
  const before = loadReviews();
  const reviews = { ...before, liczba, ocena, sprawdzono: today() };
  writeFileSync(SOURCE, JSON.stringify(reviews, null, 2) + '\n');
  for (const { p, r } of filesWithReviews(SRC, reviews)) {
    const text = read(p);
    const next = render(text, reviews);
    if (next === text) continue;
    writeFileSync(p, next);
    console.log(`zmieniono  ${r}`);
  }
  const same = before.liczba === liczba && before.ocena === ocena;
  console.log(same ? `Bez zmian w Google: ${ocena}, ${liczba} opinii.` : `Było ${before.ocena} (${before.liczba}), jest ${ocena} (${liczba}).`);
}

async function beforePush() {
  const { sprawdzono } = loadReviews();
  if (sprawdzono === today()) return;
  const live = await liveCommit();
  if (live && !changedFiles(live).some((f) => f.startsWith('src/'))) return;
  console.error(`Strona się zmienia, a liczba opinii Google była sprawdzona ostatnio ${sprawdzono}. Sprawdź ją (skill opinie-google), zapisz w commicie i wypchnij ponownie.`);
  process.exit(1);
}

// CLI
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, ...args] = process.argv.slice(2);
  if (mode === '--przed-push') {
    await beforePush();
    process.exit(0);
  }
  if (mode === '--ustaw') setReviews(...args);
  const { errors, warnings } = checkReviews(resolve(SRC));
  for (const w of warnings) console.log(`warn  ${w}`);
  for (const e of errors) console.log(`ERROR ${e}`);
  const { liczba, ocena, sprawdzono } = loadReviews();
  console.log(`\nOpinie Google: ${ocena}, ${liczba} (sprawdzone ${sprawdzono}): ${errors.length} błędów, ${warnings.length} ostrzeżeń.`);
  process.exit(errors.length ? 1 : 0);
}
