# Landing brief

Fill this in per page. Claude reads it before writing anything and never invents what is missing.
Fields marked (auto) are filled by Claude during `new-landing` / `publish`.

Source: content migrated from the existing WordPress site https://osktailor.pl (November 2026).

## Identity
- BRAND: OSK Tailor
- BRAND_INITIAL: T
- LOGO: src/img/logo.webp (white wordmark on transparent background; use only on dark backgrounds)
- THEME_COLOR: #1b73e8 (secondary accent: yellow #FFD300; dark #212529 / #01060F; light #EFF4FA)
- Fonts: Russo One (headings), Roboto (body), self-hosted in src/fonts
- LANG: pl
- LOCALE: pl_PL
- LEGAL_ENTITY: MK Drift Michał Krawiec, ul. Antoniego Antczaka 7a, lok. 7, 80-041 Gdańsk, NIP 5783086901, REGON 525147544 (PORD register no. 02002261)
- CONTACT_EMAIL: biuro@osktailor.pl
- Phone: +48 725 563 155 (also WhatsApp)
- Social profiles (become schema.org `sameAs`):
  - https://www.facebook.com/people/OSK-Tailor/61574449417575/
  - https://www.instagram.com/osk_tailor_naukajazdygdansk/
  - https://www.tiktok.com/@osk.tailor
  - https://www.youtube.com/@OSKTailor
  - https://www.trojmiasto.pl/OSK-Tailor-Nauka-Jazdy-Gdansk-o100676.html
- SOCIAL_POSTS: blog posts go to the Google Business Profile, Facebook and Instagram through Buffer (chosen on 30.12.2026); key in the GitHub secret BUFFER_API_KEY

## Hosting
- REPO_NAME: osktailor
- REPO_OWNER: GKunc
- CUSTOM_DOMAIN: osktailor.pl (DNS at OVH points to GitHub Pages since 2026-11-22)
- SITE_URL: https://osktailor.pl
- INDEXNOW_KEY: de6826ab9833b35552edaeceef822f0c

## Page copy
- PAGE_TITLE: Nauka jazdy Gdańsk – kurs prawa jazdy kat. B
- H1_HEADLINE: Chcesz szybko zdobyć prawo jazdy kat. B w Gdańsku?
- SUBHEADLINE: OSK Tailor to rodzinna szkoła jazdy w samym sercu Gdańska. Uczymy nowocześnie, bez nerwów i presji, na manualu (Kia Rio 4) lub automacie (Skoda Kamiq), z tempem i grafikiem dopasowanym do Ciebie.
- META_DESCRIPTION: Kurs prawa jazdy kat. B w Gdańsku: biuro 5 min od Dworca Głównego, auta jak w PORD, teoria online 24/7. TOP 10 zdawalności w PORD Gdańsk w II półroczu 2025.
- CTA_LABEL: Zapisz się na kurs
- LLMS_SUMMARY: OSK Tailor is a family-run driving school in Gdańsk, Poland, teaching category B (car) courses on manual (Kia Rio 4) and automatic (Skoda Kamiq) cars. Its office is in the Zieleniak building (ul. Wały Piastowskie 1, lok. 508D), 5 minutes from Gdańsk Główny station. Theory is taught online with 24/7 access for 120 days; the standard course costs 4300 PLN and can be paid in two 0% instalments.
- BLOG_TITLE: Praktyczny poradnik kierowcy
- BLOG_DESCRIPTION: Poradnik OSK Tailor Gdańsk: przepisy ruchu drogowego, egzamin w PORD, ceny prawa jazdy w Gdańsku i aktualności szkoły jazdy.

## Business
- What is offered: category B driving course (standard, express, extended), manual and automatic; refresher driving lessons (jazdy doszkalające) also for students of other schools.
- Course includes: online theory 24/7 for 120 days with consultations online or in person; mandatory first-aid training with a paramedic; 30 h of driving with an instructor; internal practical exam; flexible scheduling in Gdańsk; possible change of instructor; cars identical to PORD Gdańsk (Kia Rio 4).
- Target audience: people in Gdańsk getting a category B licence, and parents/grandparents choosing a course for a child or grandchild.
- Main problem solved: passing the PORD exam quickly and without stress, becoming a safe driver.
- Unique selling points: TOP 10 pass rate in PORD Gdańsk in H2 2025 (always state the period: the yearly 43.6% and H1 2026 41.2% are below the Gdańsk-schools average); cars identical to the exam cars; office in the city centre (Zieleniak, 5 min from the main station), so lessons start on exam routes; family atmosphere, patient instructors; transparent prices, no hidden fees; Złota Firma award.
- Price / offer: standard course 4300 PLN (from 1.12.2026); 2 instalments 0%. All prices on the site are typed by hand in src/ (cennik table, homepage, structured data, llms.txt); since 23.11.2026 the pricing page no longer loads prices from the office n8n sheet, so a price change means editing the site. External costs: medical exam ~200 zł, photo ~50 zł, PORD theory exam 59 zł, PORD practical exam 239 zł, licence issue 100 zł.
- Promotion (from the owner, 30.11.2026): "Ostatnie promocyjne 2 miejsca" (started as 10 places; on 08.12.2026 5 remained; on 30.12.2026 the owner said 2 remain) — standard course (manual) 4100 zł instead of 4300 zł (save 200 zł), for sign-ups until 31.12.2026 or until the places run out; then back to 4300 zł. Condition: the student passes the PORD theory exam within 1 month of signing the contract. Manual only, not automat. Promotions do not combine; only one at a time. Shown on cennik/#promocja; the yellow bar on every page links there.
- Districts served: Śródmieście, Orunia, Chełm, Wrzeszcz, Morena, Zaspa, Przymorze, Oliwa and others on request.
- Location / service area: Gdańsk. Office: ul. Wały Piastowskie 1, lok. 508D, 80-855 Gdańsk (Zieleniak). Office hours Mon–Fri 10:00–18:00, Sat–Sun closed. Visits by prior SMS/Messenger/phone. Driving lessons start at ul. Rajska 14 (small car park next to the Solidarność building), not at the office (confirmed by the owner, 28.12.2026).
- Online theory platform: https://imageprawojazdy.pl/

## Proof (real only)
- Testimonials (public Google reviews, already shown on osktailor.pl; reuse confirmed by owner):
  - "Świetni instruktorzy! Otrzymałem odpowiedź na każde pytanie i wiele cennych wskazówek do egzaminu, ale też do bezpiecznej, ekonomicznej jazdy, a wszystko w miłej atmosferze. Polecam, egzamin zdałem za pierwszym razem." (karciarz 04, Google)
  - "Pani Iza świetnie mnie przygotowała do egzaminu, jazdy z nią to był wartościowy czas w dobrej atmosferze, jeszcze raz dziękuję za przygotowanie!" (Eryk, Google)
  - "Bardzo przyjemna atmosfera oraz wysokie kompetencje instruktorów, to połączenie sprawia ze zdanie egzaminu za 1 razem po nauce w tej szkółce nie jest niczym ciężkim" (Szymon Uhlenberg, Google)
- Numbers / results (with source):
  - Google rating 4.9, 150 reviews (Google Maps profile, 30 December 2026)
  - PORD Gdańsk practical exam cat. B pass rate, OSK Tailor (MK Drift): 48.8% (H2 2025), 41.2% (H1 2026), 43.6% yearly, 140 exams, 01.07.2025–30.06.2026. Gdańsk schools average: 44.9% / 43.2% / 44.0% (16 138 exams). All PORD Gdańsk candidates: 32.35%. Source: PORD reports.
  - Award: Złota Firma (https://www.zlotafirma.pl/company/osk-tailor-5231820)
- Client logos: none

## FAQ (from osktailor.pl/cennik)
- Q: Jaka jest cena kursu prawa jazdy kat. B w Gdańsku?
  A: Kurs standardowy w OSK Tailor kosztuje 4300 zł. Do tego dochodzą opłaty niezależne od szkoły: badanie lekarskie ok. 200 zł, zdjęcie ok. 50 zł, egzamin teoretyczny w PORD 59 zł, praktyczny 239 zł i wydanie prawa jazdy 100 zł.
- Q: Czy można zapłacić za kurs w ratach?
  A: Tak, płatność można rozłożyć na dwie raty 0%, bez udziału banku.
- Q: Ile trwają jazdy dodatkowe?
  A: Jedna godzina jazd dodatkowych trwa 60 minut.
- Q: Czy mogę rozpocząć kurs w dowolnym momencie?
  A: Tak, zapisy prowadzimy na bieżąco.
- Q: Na jakich samochodach odbywa się kurs?
  A: Kia Rio 4 (manual), identyczna jak w PORD Gdańsk, oraz Skoda Kamiq (automat).

## Author (for blog posts and E-E-A-T)
- AUTHOR_NAME: Izabela Kunc
- AUTHOR_URL: https://osktailor.pl/author/iza-kunc/ (author page in this repo: src/author/iza-kunc/)
- AUTHOR_JOB_TITLE: Kierownik OSK Tailor, instruktorka nauki jazdy (as on /poznaj-nas/)
- AUTHOR_BIO: Kierownik OSK Tailor i instruktorka nauki jazdy w Gdańsku. Uczy cierpliwie, bez presji i we własnym tempie kursanta (from her own text on /poznaj-nas/).

## Voice
- Tone: warm, family, direct "Ty" form; encouraging, a bit playful ("zawsze 100% z klasą – w życiu i na szosie!").
- Words to use: kurs szyty na miarę, bez stresu, z klasą, auta jak w PORD, centrum Gdańska.
- Words to avoid: guarantees of passing.

## SEO
- Primary keyword: nauka jazdy Gdańsk
- Secondary keywords: prawo jazdy kat. B Gdańsk, szkoła jazdy Gdańsk, kurs prawa jazdy Gdańsk cena, OSK Gdańsk automat
- Competitors / reference sites: other Gdańsk OSKs from the price analysis posts

## Forms, analytics, compliance
- FORM_ENDPOINT: https://osktailor-pl-form.rozbieganekobiety.workers.dev (Cloudflare Worker in worker/, deploy: node tools/form-worker.mjs deploy)
- FORM_PROVIDER: Resend (sender formularz@osktailor.pl; domain osktailor.pl must be verified in Resend) + Cloudflare Turnstile (site key 0x4AAAAAAGJB79_did11xQwB)
- ANALYTICS: Google Analytics 4 (G-DRBTVPR0PM) through the Google tag GT-PZSPFKNH, loaded only after consent (cookie banner in src/js/main.js, Google consent mode v2 basic); each tool runs only with its own consent, the refused one is switched off completely
- ANALYTICS_ID: GT-PZSPFKNH
- ADS: Google Ads AW-17056167033; conversions copied from the old site's GTM-TSMJTHXB (phone click, e-mail click, Zapisy form, Kontakt form, Kontakt page visit), only with marketing consent. Measurement only: no remarketing and no form data ("enhanced conversions") for Google, because neither the banner nor the privacy policy mentions them. GTM itself is not used on the new site; the AW-… snippet from the Google Ads "install manually" screen is this same tag, never paste it into the pages (it would run without consent and count twice).
- COOKIE_CONSENT: own banner (Akceptuję / Odrzucam / Wybieram; on the homepage phone view it stands above the quick-contact bar), choice in localStorage 'cookie-consent' for 12 months; footer button 'Ustawienia cookies' reopens it
- AI_CRAWLERS: allow-all

## Search engine verification (optional; the publish skill asks for these after launch)
- GOOGLE_SITE_VERIFICATION:
- BING_SITE_VERIFICATION:

## Facts Claude must not invent
- Prices other than the ones above, promotion terms, pass rates, instructor names beyond Magda, Michał, Iza (mentioned in reviews/posts).
