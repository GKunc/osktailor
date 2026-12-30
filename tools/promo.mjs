// Takes the promotion off a page. It stays in src/ after its last day ("do" in brief/ceny.json), but
// tools/build.mjs publishes the site without it. Everything that is only true during the promotion must
// therefore be one of the parts below, or an Offer with priceValidUntil in the structured data.
import { writeFileSync } from 'node:fs';
import { walk, read, mapJsonLd } from './lib.mjs';

/** Classes of the elements that belong to the promotion. For a sentence: <span class="promo-only">…</span>. */
const PARTS = ['promo-bar', 'promo-section', 'promo-callout', 'calc-promo', 'promo-only'];
const PART = new RegExp(`[ \\t]*<(\\w+)\\b[^>]*\\bclass="(?:[^"]*\\s)?(?:${PARTS.join('|')})(?:\\s[^"]*)?"[^>]*>[\\s\\S]*?</\\1>\\n?`, 'g');

function assertWhole(part, tag) {
  const count = (re) => (part.match(re) || []).length;
  if (count(new RegExp(`<${tag}\\b`, 'g')) !== count(new RegExp(`</${tag}>`, 'g'))) {
    throw new Error(`A promotion part has another <${tag}> inside, so its end cannot be found: ${part.trim().slice(0, 90)}…`);
  }
}

const withoutOffers = (key, value) => (Array.isArray(value) ? value.filter((item) => !item?.priceValidUntil) : value);

/** The page as it looks when the promotion is over. */
export function withoutPromo(html) {
  const rest = html.replace(PART, (part, tag) => { assertWhole(part, tag); return ''; });
  return mapJsonLd(rest, (json) => json.includes('"priceValidUntil"'), withoutOffers);
}

export const hasPromo = (html) => html.search(PART) !== -1;

/** Used by tools/build.mjs: takes the promotion off every page of a built site. */
export function hidePromo(dir) {
  for (const file of walk(dir).filter((p) => p.endsWith('.html'))) {
    const html = read(file);
    const rest = withoutPromo(html);
    if (rest !== html) writeFileSync(file, rest);
  }
}
