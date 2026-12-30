# Landing page template

Static landing page: plain HTML, CSS, JS. No build step for the site itself; CI copies `src/` to `_site/` (adds sitemap lastmod) and deploys it to GitHub Pages.
One repo per landing page. Start with the `new-landing` skill; hosting is handled by the `publish` skill. A new computer, or tooling that misbehaves → `dev-setup` skill (`node tools/doctor.mjs`).

## Rules
- All page source lives in `src/`. Keep it dependency-free. Repo tooling lives in `tools/` (Node, no npm deps).
- Placeholders look like `{{NAME}}`; the values live in `brief/landing.md`. No `{{` may remain at release (except `src/blog/_template.html`).
- Prices are typed by hand; the one source is `brief/ceny.json`. Any price or promotion change goes through the `zmiana-ceny` skill; `node tools/ceny.mjs` (also run by check/verify/CI) fails when any page disagrees.
- The Google rating and number of reviews come from `brief/opinie.json`. Every update of the site runs the `opinie-google` skill before its commit; it reads the Google profile and updates all pages. The pre-push hook stops a push that changes `src/` without today's reading.
- Read `brief/landing.md` (via the `domain-knowledge` skill) before writing any copy. Never invent facts, numbers, testimonials or legal details. Remove a section rather than ship filler.
- Mobile-first, semantic HTML, one `<h1>`, accessible forms, no layout shift, works without JS.
- Relative links inside the site (it may live under `/<repo>/`), except `404.html`, which uses absolute `SITE_URL` links.
- Service pages (`/prawo-jazdy-na-automat-gdansk/`, `/kurs-prawa-jazdy-kat-b-gdansk-centrum/`) are `Service` + `WebPage`, listed in the "Kursy" menu, not in the blog.
- Every new page goes into `sitemap.xml` and `llms.txt`; every post (at `/<slug>/`, short and without typos; when a slug changes, leave a redirect stub at the old path, like `src/faq/index.html`) also into `blog/index.html` and `blog/feed.xml`.
- Every new post also goes to the Google Business Profile, Facebook and Instagram: texts in `social/<slug>.md`, picture `social/<slug>.jpg` (skill `blog-post`). After a deploy `.github/workflows/social.yml` publishes them through Buffer, so a push to `main` is also a social media publication: the user approves the texts first.
- For every new post always ask the user when it should be published (skill `blog-post`). A post with a future `datePublished` waits in `src/` but stays out of the built site; `.github/workflows/scheduled-changes.yml` publishes it that morning (`node tools/schedule.mjs list` shows what is planned).
- The promotion goes off the site by itself the day after `promocja.do` in `brief/ceny.json`, by the same workflow. Anything said about it must stand in a marked part (`tools/promo.mjs`, skill `zmiana-ceny`).
- The person using this is not technical: never ask them to open GitHub settings. Do hosting work with `gh`.

## Before calling anything done
1. `node tools/verify.mjs` passes (release checks, build, HTML validation, internal links; `--lighthouse` adds Lighthouse on the pages changed since the live version, `--lighthouse --all` on every page).
2. Preview (`.claude/launch.json` → `site`) checked with Chrome DevTools MCP: console clean, 375px and desktop, light and dark.
3. After pushing: `gh run watch` succeeds (CI also runs html-validate, lychee and Lighthouse) and the live URL returns 200.

## Skills (`.claude/skills/`)
dev-setup, new-landing, publish, domain-knowledge, seo, blog-post, audit, webmcp, zmiana-ceny, opinie-google
