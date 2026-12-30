#!/usr/bin/env node
// Social posts for blog articles: Google Business Profile, Facebook and Instagram, sent through Buffer.
// The texts live in social/<slug>.md (one "## Google", "## Facebook" and "## Instagram" section), the
// Instagram picture in social/<slug>.jpg. .github/workflows/social.yml publishes them after a deploy.
//
// Usage:
//   node tools/social.mjs image <slug>      make social/<slug>.jpg from the article's title and graphic
//   node tools/social.mjs preview <slug>    print exactly what would be published
//   node tools/social.mjs status            show the profiles connected to Buffer          (needs BUFFER_API_KEY)
//   node tools/social.mjs publish [slug]    publish now, skipping networks that already have the post
//                                           (needs BUFFER_API_KEY; without a slug: articles from the last 14 days)
import { existsSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, SRC, read, siteUrl, urlToFile, chromePath } from './lib.mjs';
import { isWaiting } from './schedule.mjs';
import { hasKey, listChannels, listPosts, uploadImage, shareNow, waitUntilSent } from './buffer.mjs';

const SOCIAL = join(ROOT, 'social');
/** Articles published from this day on must have social posts. Older ones may have them. */
const REQUIRED_SINCE = '2026-12-30';
/** Without a slug only fresh articles go out, so a new Buffer account never gets the whole archive. */
const FRESH_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

const PHONE = /(?:\+48[\s-]?)?\b\d{3}[\s-]?\d{3}[\s-]?\d{3}\b|\b\d{2}[\s-]\d{3}[\s-]\d{2}[\s-]\d{2}\b/;
const LINK = /https?:\/\/|www\.|osktailor\.pl/i;
const HASHTAG = /#[\p{L}\d_]+/gu;
const MAX_HASHTAGS = 5;

/** Adds a paragraph at the end of the text, but above a closing line of hashtags. */
function addBeforeHashtags(text, paragraph) {
  const hashtags = text.match(/\n(#[^\n]*)$/)?.[1] || '';
  const body = text.slice(0, text.length - hashtags.length).trim();
  return [body, paragraph, hashtags].filter(Boolean).join('\n\n');
}

/**
 * The networks. Texts are written without the link; `compose` adds it the way each network needs it.
 * `belongsTo` recognises an already published post by that same link.
 */
const NETWORKS = [
  {
    name: 'Google',
    service: 'googlebusiness',
    maxLength: 1500,
    compose: (text) => text,
    image: (article) => article.image,
    metadata: (article) => ({ google: { type: 'whats_new', detailsWhatsNew: { button: 'learn_more', link: article.url } } }),
    belongsTo: (post, article) => post.metadata?.details?.link === article.url,
    problems: (text) => (PHONE.test(text) ? ['has a phone number, Google rejects such posts'] : []),
  },
  {
    name: 'Facebook',
    service: 'facebook',
    maxLength: 5000,
    compose: (text, article) => `${text}\n\nCały wpis: ${article.url}`,
    image: (article) => article.image,
    metadata: () => ({ facebook: { type: 'post' } }),
    belongsTo: (post, article) => post.text.includes(article.url),
    problems: () => [],
  },
  {
    name: 'Instagram',
    service: 'instagram',
    maxLength: 2200,
    compose: (text, article) => addBeforeHashtags(text, `Cały wpis: ${article.shortUrl}`),
    image: (article) => article.card,
    metadata: () => ({ instagram: { type: 'post', shouldShareToFeed: true } }),
    belongsTo: (post, article) => post.text.includes(article.shortUrl),
    problems: (text) => ((text.match(HASHTAG) || []).length > MAX_HASHTAGS ? [`has more than ${MAX_HASHTAGS} hashtags`] : []),
  },
];

// --- articles and their social texts ---

const textFile = (slug) => join(SOCIAL, `${slug}.md`);
const cardFile = (slug) => join(SOCIAL, `${slug}.jpg`);
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const slugsWithTexts = () => (existsSync(SOCIAL) ? readdirSync(SOCIAL) : [])
  .filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -'.md'.length));

/** What the posts need to know about src/<slug>/index.html, or null when there is no such article. */
function loadArticle(slug, dir = SRC) {
  const file = join(dir, slug, 'index.html');
  if (!existsSync(file)) return null;
  const html = read(file);
  const meta = (property) => decode(html.match(new RegExp(`<meta property="${property}" content="([^"]*)"`))?.[1] || '');
  const url = `${siteUrl(dir)}${slug}/`;
  return {
    slug,
    url,
    shortUrl: url.replace('https://', ''),
    title: meta('og:title'),
    image: urlToFile(meta('og:image'), dir),
    card: cardFile(slug),
    published: html.match(/"datePublished":\s*"(\d{4}-\d{2}-\d{2})/)?.[1] || '',
  };
}

/** { Google: "...", Facebook: "...", Instagram: "..." } from the "## " sections of a social/<slug>.md file. */
function parseTexts(markdown) {
  const sections = markdown.replace(/<!--[\s\S]*?-->/g, '').split(/^## +/m).slice(1);
  return Object.fromEntries(sections.map((section) => {
    const [name, ...lines] = section.split('\n');
    return [name.trim(), lines.join('\n').trim()];
  }));
}
const loadTexts = (slug) => parseTexts(read(textFile(slug)));

function textProblems(network, text, article) {
  if (!text) return [`has no text under "## ${network.name}"`];
  const problems = network.problems(text);
  const length = network.compose(text, article).length;
  if (length > network.maxLength) problems.push(`is ${length} characters long (max ${network.maxLength})`);
  if (LINK.test(text)) problems.push('contains a link; leave it out, the tool adds it');
  return problems;
}

function articleProblems(slug, dir) {
  const article = loadArticle(slug, dir);
  if (!article) return ['there is no such article in src/'];
  const texts = loadTexts(slug);
  const problems = NETWORKS.flatMap((n) => textProblems(n, texts[n.name], article).map((p) => `the ${n.name} post ${p}`));
  if (!article.image) problems.push('the article has no og:image');
  if (!existsSync(article.card)) problems.push(`no Instagram picture (run node tools/social.mjs image ${slug})`);
  return problems;
}

/** Used by tools/check.mjs: every new article has complete social posts. Returns a list of errors. */
export function checkSocial(articleSlugs, dir = SRC) {
  const written = slugsWithTexts();
  const missing = articleSlugs
    .filter((slug) => !written.includes(slug) && loadArticle(slug, dir).published >= REQUIRED_SINCE)
    .map((slug) => `social/${slug}.md: missing (Google, Facebook and Instagram posts for this article, see the blog-post skill)`);
  const broken = written.flatMap((slug) => articleProblems(slug, dir).map((p) => `social/${slug}.md: ${p}`));
  return [...missing, ...broken];
}

// --- publishing ---

function isFresh(slug) {
  const published = loadArticle(slug)?.published;
  return !isWaiting(published) && Date.now() - Date.parse(published) < FRESH_DAYS * DAY_MS;
}

/** The connected profile for a network; null when there is none. Throws when it cannot be used. */
function pickChannel(network, channels) {
  const matching = channels.filter((c) => c.service === network.service);
  if (!matching.length) return null;
  if (matching.length > 1) throw new Error(`${matching.length} profiles are connected in Buffer, keep only the right one`);
  const [channel] = matching;
  if (channel.isDisconnected) throw new Error('the profile lost its connection: refresh it in Buffer (Channels)');
  if (channel.isLocked) throw new Error('the profile is locked in Buffer (over the limit of the free plan)');
  if (network.service === 'instagram' && channel.type === 'profile') {
    throw new Error('this is a personal Instagram account: switch it to a business or creator account and connect it again');
  }
  return channel;
}

/** Publishes one article on one network. Returns a line for the summary. */
async function publishOn(network, article, channels) {
  const channel = pickChannel(network, channels);
  if (!channel) return { state: 'skipped', note: 'no profile connected in Buffer' };

  const existing = (await listPosts(channel, `${article.published}T00:00:00.000Z`)).find((p) => network.belongsTo(p, article));
  if (existing) return { state: 'already there', note: existing.externalLink || existing.status };

  const assetId = await uploadImage(channel.organizationId, network.image(article));
  const text = network.compose(loadTexts(article.slug)[network.name], article);
  const id = await shareNow({ channel, text, assetId, metadata: network.metadata(article) });
  const post = await waitUntilSent(id);
  if (post.status !== 'sent') return { state: 'sending', note: 'accepted by Buffer, not confirmed by the network yet' };
  return { state: 'published', note: post.externalLink || '' };
}

const report = (network, { state, note }) => console.log(`${network.name.padEnd(10)} ${state}${note ? `: ${note}` : ''}`);

async function assertLive(url) {
  const { status } = await fetch(url, { method: 'HEAD' });
  if (status !== 200) throw new Error(`${url} answers ${status}: publish the page first`);
}

/** Publishes one article everywhere. One failing network does not stop the others. Returns true when none failed. */
async function publishArticle(slug, channels) {
  console.log(`\n${slug}`);
  const problems = articleProblems(slug);
  if (problems.length) { console.log(`::error::${slug}: ${problems.join('; ')}`); return false; }
  const article = loadArticle(slug);
  await assertLive(article.url);
  let ok = true;
  for (const network of NETWORKS) {
    try {
      report(network, await publishOn(network, article, channels));
    } catch (e) {
      console.log(`::error::${network.name}: ${e.message}`);
      ok = false;
    }
  }
  return ok;
}

// --- commands ---

function image(slug) {
  const article = loadArticle(slug);
  if (!article?.image) throw new Error(`src/${slug}/index.html is missing or has no og:image`);
  const query = new URLSearchParams({ image: pathToFileURL(article.image).href, title: article.title, site: article.shortUrl.split('/')[0] });
  execFileSync(chromePath(), [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--allow-file-access-from-files', '--virtual-time-budget=3000', '--window-size=1080,1350',
    `--screenshot=${article.card}`, `${pathToFileURL(join(ROOT, 'tools/social-card.html')).href}?${query}`,
  ], { stdio: 'ignore' });
  console.log(`wrote ${relative(ROOT, article.card)} (${Math.round(statSync(article.card).size / 1024)} KB)`);
}

function preview(slug) {
  const problems = articleProblems(slug);
  if (problems.length) throw new Error(problems.join('\n'));
  const article = loadArticle(slug);
  const texts = loadTexts(slug);
  for (const network of NETWORKS) {
    console.log(`\n===== ${network.name} (picture: ${relative(ROOT, network.image(article))}) =====\n`);
    console.log(network.compose(texts[network.name], article));
  }
  console.log(`\nThe Google post also gets a "Dowiedz się więcej" button to ${article.url}`);
}

async function status() {
  const channels = await listChannels();
  let ok = true;
  for (const network of NETWORKS) {
    try {
      const channel = pickChannel(network, channels);
      if (!channel) { report(network, { state: 'not connected' }); ok = false; continue; }
      report(network, { state: 'ready', note: `${channel.displayName || channel.name} ${channel.externalLink || ''}`.trim() });
    } catch (e) {
      console.log(`::error::${network.name}: ${e.message}`);
      ok = false;
    }
  }
  if (!ok) process.exitCode = 1;
}

async function publish(slug) {
  const slugs = slug ? [slug] : slugsWithTexts().filter(isFresh);
  if (slug && !existsSync(textFile(slug))) throw new Error(`social/${slug}.md does not exist`);
  if (!slugs.length) { console.log(`No articles with social posts from the last ${FRESH_DAYS} days.`); return; }
  const channels = await listChannels();
  for (const s of slugs) if (!(await publishArticle(s, channels))) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [name, slug] = process.argv.slice(2);
  const command = { image, preview, status, publish }[name];
  const needsSlug = name === 'image' || name === 'preview';
  if (!command || (needsSlug && !slug)) {
    console.error('Usage: node tools/social.mjs image <slug> | preview <slug> | status | publish [slug]');
    process.exit(1);
  }
  if (!needsSlug && !hasKey()) {
    console.log('::warning::Buffer is not connected yet (no BUFFER_API_KEY), so nothing was published on social media.');
    process.exit(0);
  }
  try {
    await command(slug);
  } catch (e) {
    console.log(`::error::${e.message}`);
    process.exitCode = 1;
  }
}
