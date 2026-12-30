#!/usr/bin/env node
// Changes that happen on their own day. .github/workflows/scheduled-changes.yml looks every morning whether
// one is due and deploys the site again; tools/build.mjs builds it as it should look on that day:
// - An article whose datePublished is in the future lives in src/ like any other, so price, promotion and
//   review updates reach it too, but it stays out of the public site until then (tools/hide-article.mjs).
// - The promotion goes away the day after "do" in brief/ceny.json (tools/promo.mjs).
//
// Usage:
//   node tools/schedule.mjs list    show what is planned
//   node tools/schedule.mjs due     show what should have changed on the live site by today but has not
//                                   (in GitHub Actions also written to the step output "due")
//   SITE_TODAY=2027-01-05 node tools/build.mjs    build the site as it will look on that day
import { appendFileSync } from 'node:fs';
import { basename, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { SRC, walk, rel, read, siteUrl, sitemapUrls, urlToFile, isoDay, today } from './lib.mjs';
import { loadPrices } from './ceny.mjs';
import { entriesFor, hideArticle } from './hide-article.mjs';
import { hasPromo } from './promo.mjs';

/** GitHub switches the daily job off after 60 days without a commit. */
const MAX_DAYS_AHEAD = 55;
const DAY_MS = 24 * 60 * 60 * 1000;

const daysFromToday = (day) => Math.round((Date.parse(day) - Date.parse(today())) / DAY_MS);
const humanDay = (day) => new Date(day).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// --- articles ---

function loadArticle(url, dir) {
  const file = urlToFile(url, dir);
  const html = file ? read(file) : '';
  if (!/"@type":\s*"BlogPosting"/.test(html)) return null;
  return {
    slug: basename(dirname(file)),
    url,
    html,
    title: html.match(/<meta property="og:title" content="([^"]*)"/)?.[1] || '',
    date: html.match(/"datePublished":\s*"(\d{4}-\d{2}-\d{2})/)?.[1] || '',
  };
}
const loadArticles = (dir) => sitemapUrls(dir).map((url) => loadArticle(url, dir)).filter(Boolean);

export const isWaiting = (day) => day > today();
export const waitingArticles = (dir = SRC) => loadArticles(dir).filter((a) => isWaiting(a.date));
/** Articles dated today or yesterday. A waiting one goes public without a new commit, so git cannot tell. */
export const justPublished = (dir = SRC) => loadArticles(dir).filter((a) => !isWaiting(a.date) && daysFromToday(a.date) >= -1);

/** Used by tools/build.mjs: takes the waiting articles out of a built site. Returns them. */
export function hideWaiting(dir) {
  const waiting = waitingArticles(dir);
  for (const article of waiting) hideArticle(article, dir);
  return waiting;
}

// --- checks ---

/** The page of a waiting article shows its publication day. */
function pageDateProblems({ slug, date, html }) {
  const byline = html.match(/<p class="post-meta">[\s\S]*?<\/p>/)?.[0] || '';
  const expected = {
    'article:published_time': html.includes(`<meta property="article:published_time" content="${date}`),
    byline: byline.includes(`<time datetime="${date}">${humanDay(date)}</time>`),
  };
  return Object.entries(expected).filter(([, ok]) => !ok).map(([place]) => `${slug}/index.html: ${place} does not say ${date} (${humanDay(date)})`);
}

/** So does every entry that points to it: cards on other pages, the feed. */
function entryDateProblems({ slug, date }, file, dir) {
  const entries = entriesFor(slug, read(file)).join('\n');
  const days = [
    ...[...entries.matchAll(/<time datetime="([^"]*)">([^<]*)<\/time>/g)].map(([, day, words]) => (words === humanDay(day) ? day : `${day} (${words})`)),
    ...[...entries.matchAll(/<pubDate>([^<]*)<\/pubDate>/g)].map(([, day]) => isoDay(new Date(day))),
  ];
  return days.filter((day) => day !== date).map((day) => `${rel(file, dir)}: the entry for ${slug} says ${day}, the article ${date} (${humanDay(date)})`);
}

/** Used by tools/check.mjs. Returns a list of errors. */
export function checkSchedule(dir = SRC) {
  const errors = [];
  const files = walk(dir).filter((p) => /\.(html|xml)$/.test(p));
  for (const article of waitingArticles(dir)) {
    errors.push(...pageDateProblems(article), ...files.flatMap((file) => entryDateProblems(article, file, dir)));
    if (daysFromToday(article.date) > MAX_DAYS_AHEAD) {
      errors.push(`${article.slug}/index.html: ${article.date} is more than ${MAX_DAYS_AHEAD} days ahead; GitHub may switch the daily job off before then`);
    }
  }
  return errors;
}

// --- commands ---

const print = ({ date, title, url }) => console.log(`${date}  ${title}  ${url}`);

function list() {
  const waiting = waitingArticles().sort((a, b) => a.date.localeCompare(b.date));
  const { promo, promoOn } = loadPrices();
  if (!waiting.length) console.log('No articles are waiting.');
  waiting.forEach(print);
  console.log(promoOn ? `${promo.do}  last day of the promotion: ${promo.nazwa}` : 'No promotion today.');
}

/** A file of the live site; empty when it cannot be read. */
const live = (path) => fetch(siteUrl() + path).then((res) => (res.ok ? res.text() : '')).catch(() => '');

async function due() {
  const [sitemap, home] = await Promise.all([live('sitemap.xml'), live('')]);
  // Without the live sitemap every article counts as due: one deploy too many does no harm.
  const articles = loadArticles(SRC).filter((a) => !isWaiting(a.date) && !sitemap.includes(`<loc>${a.url}</loc>`));
  const promoOver = !loadPrices().promoOn && hasPromo(home);
  const names = [...articles.map((a) => a.slug), ...(promoOver ? ['end-of-promotion'] : [])];
  articles.forEach(print);
  if (promoOver) console.log('The promotion is over, but the live site still shows it.');
  if (!names.length) console.log('Nothing is due.');
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `due=${names.join(' ')}\n`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const command = { list, due }[process.argv[2]];
  if (!command) {
    console.error('Usage: node tools/schedule.mjs list | due');
    process.exit(1);
  }
  await command();
}
