---
name: blog-post
description: Create or update a static blog post for this landing (outline, draft, SEO and AI-search tags, index, feed, sitemap and llms.txt updates) and its posts for the Google Business Profile, Facebook and Instagram; publish it now or on a chosen day. Use when asked to write, add or refresh an article, to publish an article on social media, or to schedule, move or cancel one ("zaplanuj wpis", "przesuń wpis", "co czeka na publikację?").
---

# blog-post

1. Read `brief/landing.md` (domain-knowledge skill). Pick or confirm one target keyword, the search intent and the question the post answers.
2. Propose title, slug (lowercase-hyphenated) and a 5-8 heading outline, headings phrased the way people ask; get a quick OK if the user is present, otherwise proceed.
   **Always ask when the article should be published**, before writing it, with AskUserQuestion: "Kiedy opublikować ten wpis?". Offer today (right after the user's OK) and two concrete coming days, with weekday and date. Never pick the day yourself; skip the question only when the user already named the day in this request. `node tools/schedule.mjs list` shows what is already waiting, so two articles do not land on one day by accident.
3. Copy `src/blog/_template.html` to `src/<slug>/index.html` (posts live at `/<slug>/`, the same URL scheme as the old WordPress site osktailor.pl) and fill every placeholder:
   - POST_TITLE, POST_DESCRIPTION (120-155 chars), SLUG, DATE and DATE_MODIFIED (YYYY-MM-DD, same on first publish): the publication day the user chose, everywhere the date appears (page, cards, feed).
   - AUTHOR_NAME / AUTHOR_URL / AUTHOR_JOB_TITLE from the brief. If there is no named author, change the JSON-LD `author` to `{ "@id": "SITE_URL/#organization" }`, set the byline (drop its author-page link) and `<meta name="author">` to the brand. A post by a named author also goes into that author's list on `src/author/<slug>/index.html`.
   - POST_IMAGE: absolute URL of a post image if you add one (1200x630), else `SITE_URL/og.png`. Then run `node tools/make-images.mjs` so the `<img>` gets lighter WebP sizes (og:image keeps the original).
   - CTA_HEADING / CTA_TEXT: one line linking the post topic to the offer.
   - Shared values (BRAND, LANG, LOCALE, THEME_COLOR, SITE_URL, CTA_LABEL) as on the home page.
4. Write POST_BODY in the brand voice: first paragraph answers the question directly; then specifics, examples, steps, a short summary. h2/h3 only (the title is the h1). No invented stats; cite sources. Link to the landing CTA and 1-3 related posts. Images: `alt`, width, height, `loading="lazy"`.
5. Wire it up (`tools/check.mjs` fails if any is missing):
   - `src/blog/index.html`: `<li>` at the top of `#post-list` with link (`href="../<slug>/"`), `<time>` and a one-sentence summary.
   - `src/blog/feed.xml`: `<item>` at the top (title, link, guid, RFC 822 pubDate, description).
   - `src/sitemap.xml`: `<url><loc>SITE_URL/<slug>/</loc></url>` (lastmod is added at deploy from the post's `dateModified` - keep it current when you edit a post).
   - `src/llms.txt`: `- [Title](URL): one-line summary` under `## Blog`.
   - `src/author/<slug>/index.html` and the category page the post belongs to: card on top, the number of posts, the list in the JSON-LD.
   - `src/index.html`: card on top of the list. The site shows the newest three; keep three published ones below any waiting article.
   - Add a link from 1-2 older related posts to the new one, as its own paragraph `<p>Przeczytaj też: <a href="../<slug>/">…</a>.</p>` or as a link inside a sentence.
6. Social posts: every new post also goes to the Google Business Profile, Facebook and Instagram (`tools/check.mjs` fails without them).
   - Write `social/<slug>.md` with the sections `## Google`, `## Facebook`, `## Instagram`; copy the shape of an existing file there. Each text is written for its network, not one text pasted three times:
     - Google: 2-3 short paragraphs, the key fact in the first sentence, no emoji needed, no phone number (Google rejects it), max 1500 characters.
     - Facebook: a hook, the 2-4 most useful facts, a reason to read on.
     - Instagram: short lines, max 5 hashtags on the last line, max 2200 characters.
   - Leave links out: the tool adds the article link (on Google as a "Dowiedz się więcej" button).
   - Same rules as the article: brand voice from the brief, no invented facts, no promise of passing, prices exactly as in `brief/ceny.json`.
   - `node tools/social.mjs image <slug>` makes the Instagram picture `social/<slug>.jpg` from the post's title and graphic. Look at it. Google and Facebook use the post's `og:image`.
   - `node tools/social.mjs preview <slug>` prints exactly what will go out.
7. Updating an existing post: change the content, set DATE_MODIFIED in the JSON-LD, the `article:modified_time` meta and the visible "Updated" date. Only for real changes. Published social posts are not updated or sent again.
8. Run `node tools/check.mjs` and the `seo` checklist on the post.
9. Show the user the article together with the three social texts, the Instagram picture and the publication day, and get one OK for all of it: pushing to `main` publishes the social posts too, a few minutes after the page (for a later day: on that morning, without asking again).
10. Published today: after the push, wait for the deploy, then for the "Social posts" run that follows it (`gh run list --workflow social.yml --limit 1`), and read its log: `gh run view <id> --log | grep -E "Google|Facebook|Instagram|error|warning"`.
   - Give the user the links to the posts, and say plainly which network is missing and why.
   - Fixed something? `gh workflow run social.yml -f slug=<slug>` sends only what is still missing.
   - "Buffer is not connected yet", or a profile lost its connection → `publish` skill, "Social media".
11. Published on a later day: see below.

## Articles that wait for their day

An article with a future `datePublished` is finished, approved and pushed to `main` like any other, but the build leaves it and every link to it out of the site (`tools/schedule.mjs`, `tools/hide-article.mjs`). `.github/workflows/scheduled-changes.yml` looks every morning, about 7:30 and again about 9:30 Polish time, for what is due, deploys the site and sends the social posts. The user's computer can be off.

- After the push: `gh run watch` succeeds, `https://osktailor.pl/<slug>/` still answers 404, and `node tools/schedule.mjs list` shows the article. Also check that the daily job is on: `gh workflow view scheduled-changes.yml` (switched off by GitHub → `gh workflow enable scheduled-changes.yml`).
- Tell the user the day, the approximate hour, and that GitHub can be late. If publishing fails, GitHub e-mails the owner of the repo. The repo is public, so a waiting article can be found there by someone who looks for it.
- Preview: `src/` in the local preview shows it already. `SITE_TODAY=<date> node tools/build.mjs` builds the site as it will look on that day; run `node tools/build.mjs` afterwards.
- Changes that replace something instead of adding to it (a redirect from an old address, "Nowsze dane: …", a link swapped from an older report) cannot wait: the words would show too early. Leave them out and tell the user they are to be done after the publication day.
- At most 55 days ahead: GitHub switches daily jobs off after 60 days without a change in the repo.
- `node tools/schedule.mjs list` also shows the last day of the promotion. An article (or its social texts) published after it does not mention the promotion.
- Move to another day: change the date everywhere it appears (`tools/check.mjs` lists the places that disagree), then push. Publish now: the same with today's date. Cancel: remove the article, its entries and `social/<slug>.*`.
