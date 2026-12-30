// Takes one article out of a built site, as if it had not been written yet: its page, its entries on the
// blog, home, category and author pages, in the feed, the sitemap, llms.txt and the structured data.
// Used by tools/schedule.mjs for articles that wait for their day.
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { walk, rel, read, plural, mapJsonLd } from './lib.mjs';

/** Matches a link to the article: href="../slug/", href="slug/", https://site/slug/ */
const linkTo = (slug) => new RegExp(`[/"=]${slug}/`);

/** Blocks that exist only to point to one article. */
const ENTRIES = [
  /[ \t]*<article class="hub-featured">[\s\S]*?<\/article>\n?/g, // the large card on a category page
  /[ \t]*<li\b[^>]*>\s*<(?:a|img|div)\b(?:(?!<li\b)[\s\S])*?<\/li>\n?/g, // a card, or a list item that starts with the link
  /[ \t]*<p>Przeczytaj też: <a\b[^>]*>[^<]*<\/a>[^<]*<\/p>\n?/g,
  /[ \t]*<item>[\s\S]*?<\/item>\n?/g, // blog/feed.xml
  /[ \t]*<url>[\s\S]*?<\/url>\n?/g, // sitemap.xml
  /^- \[.*\n?/gm, // llms.txt
];

/** Every entry for the article in a file. */
export function entriesFor(slug, text) {
  const link = linkTo(slug);
  return ENTRIES.flatMap((entry) => text.match(entry) || []).filter((block) => link.test(block));
}

const removeEntries = (text, link) => ENTRIES.reduce(
  (t, entry) => t.replace(entry, (block) => (link.test(block) ? '' : block)), text);

/** A link inside a sentence: the words stay, the link goes. */
const unlink = (text, link) => text.replace(/(<a\b[^>]*>)([\s\S]*?)<\/a>/g, (whole, tag, words) => (link.test(tag) ? words : whole));

/** Lists in the structured data: the article goes away, the others are numbered again. */
function pruneJsonLd(text, link) {
  const withoutItem = (key, value) => (key === 'itemListElement'
    ? value.filter((item) => !link.test(item.url || '')).map((item, i) => ({ ...item, position: i + 1 }))
    : value);
  return mapJsonLd(text, (json) => link.test(json), withoutItem);
}

/** "13 wpisów, od najnowszego" on category and author pages. */
const lowerCount = (text) => text.replace(/<p>(\d+) wpis\p{L}*(?=, od najnowszego<\/p>)/gu, (_, count) => (
  `<p>${count - 1} ${plural(count - 1, 'wpis', 'wpisy', 'wpisów')}`));

/** A category page shows its newest article large. When that one was hidden, the next one takes its place. */
function promoteNext(text) {
  if (text.includes('class="hub-featured"')) return text;
  return text.replace(/([ \t]*<ul class="hub-list">\n)\s*<li>\s*([\s\S]*?)\s*<\/div>\s*<\/li>\n/, (_, list, card) => {
    const large = card.replace('sizes="8.5rem"', 'sizes="(max-width: 900px) 100vw, 58vw"').replace('loading="lazy"', 'fetchpriority="high"');
    return `      <article class="hub-featured">\n        ${large}\n          <span class="hub-read" aria-hidden="true">Czytaj wpis</span>\n        </div>\n      </article>\n${list}`;
  });
}

function withoutArticle(text, link) {
  const rest = removeEntries(text, link);
  const page = rest === text ? text : promoteNext(lowerCount(rest));
  return pruneJsonLd(unlink(page, link), link);
}

/** Removes the article from the built site in `dir`. Throws when something still points to it. */
export function hideArticle({ slug, date }, dir) {
  const link = linkTo(slug);
  rmSync(join(dir, slug), { recursive: true });
  for (const file of walk(dir).filter((p) => /\.(html|xml|txt|js|json)$/.test(p))) {
    const text = read(file);
    if (!link.test(text)) continue;
    const hidden = withoutArticle(text, link);
    if (link.test(hidden)) {
      throw new Error(`${rel(file, dir)} still points to ${slug}, which waits until ${date}. Make this change after the article is published.`);
    }
    writeFileSync(file, hidden);
  }
}
