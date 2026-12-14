# Now You Know It website

The website for **nowyouknowit.com.au**: mock driving test kits, the free mini mocks, guides, and the `/links` page for Instagram and TikTok.

Built with [Astro](https://astro.build) and Tailwind CSS. Every page is plain HTML that loads fast. JavaScript is only used for the map, the quiz, the page-preview pop-up and the sticky buy bar.

- **Deploying and DNS:** see [DEPLOY.md](DEPLOY.md)
- **Run it on your computer** (needs Node.js 22 or newer): `npm install`, then `npm run dev`, then open http://localhost:4321. To test the finished site exactly as Netlify will serve it: `npm run build`, then `npm run serve`.

---

## Things you'll change most often

All of these are small text files in `src/data/`. Edit one, save it, and the site rebuilds when you push to GitHub.

### Prices and Whop links: `src/data/products.json`

This is the **only** place prices and Whop links live. Every page reads from it.

- Paste each real Whop link over its placeholder, for example `"whopUrl": "WHOP_NSW_KIT"` → `"whopUrl": "https://whop.com/…"`.
- A product shows **"Coming soon"** while its `price` is `null`. To launch one, set its price (e.g. `"price": 19.99`) and its Whop link.
- For a launch price, set `price` to the launch price and `regularPrice` to the normal price. The site shows the normal price crossed out. Delete `regularPrice` when the launch ends.
- Prices are in AUD. Never put the paid PDFs on the website: buyers always go through Whop.

### Links-only mode (right now) vs the full website

`src/data/site.json` → `"mode"`:

- **`"links-only"` (current):** `nowyouknowit.com.au` shows only the phone links page, for the Instagram and TikTok bio. Every other page of the website redirects to it, and only the legal pages (Terms, Privacy, Return Policy, EULA) stay reachable. The buttons go straight to the Whop product pages.
- **`"full"`:** launches the whole website. The links page moves to `nowyouknowit.com.au/links`, so if you're still using the plain domain in your bio, change it to that address at launch.

The redirect rules are written by `scripts/postbuild.mjs` after each build, so changing this one setting and pushing is all it takes.

### Guides by state

Every guide belongs to one state (its `"state"` in products.json). The site builds the state pages from that automatically:

- `/guides` groups guides by state, with a state filter at the top. States with no guides yet show "soon".
- `/guides/nsw` lists one state's guides. A page appears for a state as soon as it has at least one guide.
- Each guide's URL is `/guides/<state>/<slug without the state>`. For example, `nsw-hpt-guide` becomes `/guides/nsw/hpt-guide`.
- Kit pages show that state's guides underneath.

**To add a guide for another state**, for example a VIC Hazard Perception guide:

1. Copy a guide entry in `products.json`. Give it a slug starting with the state (`vic-hpt-guide`) and set `"state": "vic"`.
2. Put its images in `src/assets/products/vic-hpt-guide/`, named `cover-1.png` and `preview-2.png`, `preview-4.png` and so on.
3. Push. `/guides/vic` and `/guides/vic/hpt-guide` appear on their own.

### Checkout on the site (Whop embedded checkout)

Buy and "get the free mini mock" buttons open Whop's own checkout in a pop-up on this site, so buyers don't leave nowyouknowit.com.au. Whop still takes the payment and delivers the PDF, exactly as on the Whop page.

- **Turning it on for a product:** add its Whop plan ID as `"whopPlan": "plan_…"` in `products.json`. Find it in Whop under your product's pricing/plan settings, or in the product's checkout link. Products without one go straight to their Whop page.
- **Switching it off everywhere:** set `"embed": false` under `checkout` in `src/data/site.json`. Every button then goes to the Whop page.
- **Fallbacks:** every button is a normal link to the Whop page, so it still works if Whop's script loads slowly or not at all. The pop-up also has an "Open it on Whop instead" link.
- **`/links` is left as plain Whop links on purpose.** Instagram and TikTok open links in their own in-app browser, where a full Whop page is the most reliable checkout.
- **After an off-site payment step** (a bank check, 3D Secure or PayPal), Whop sends the buyer to `/checkout/return`, which shows whether the payment went through. Nothing is unlocked on that page; Whop delivers the kit.

### Click dashboard (`/dashboard`)

Every link click on the site is counted: internal pages, Whop, Instagram, TikTok and email. See them at **nowyouknowit.com.au/dashboard**, by day, week, month or year, filtered by link and page, with a CSV download.

- **Setup (once):** in Netlify, go to **Project configuration → Environment variables**, add `DASHBOARD_PASSWORD` with a password of your choice, then **Deploys → Trigger deploy**.
- **Your own clicks:** tick "Don't count my clicks on this device" on the dashboard, on each phone or computer you use.
- **Privacy:** only the date (Sydney time), the link, its text and the page are stored. No cookies, IP addresses or personal details.
- **How it works:** `src/components/ClickTracker.astro` sends each click to `netlify/functions/track.mjs`, which saves it in Netlify Blobs (store `clicks`). `netlify/functions/clicks.mjs` builds the report. Switch tracking off with `analytics.clickTracking: false` in `site.json`.
- **Test locally:** `DASHBOARD_PASSWORD=test npm run dev:functions`, then open http://localhost:4321/dashboard. Clicks go to a local store in `.netlify/blobs-local`.

### Live "N sold" badges on the links page

The paid kit buttons show how many have sold, live from Whop. A small Netlify function (`netlify/functions/sales.mjs`) asks Whop for each kit's successful payments, so refunded, disputed and failed payments aren't counted. Netlify keeps the answer for 10 minutes.

- **Setup (once):**
  1. In Whop, create an API key with the **`payment:basic:read`** permission.
  2. In Netlify, go to **Project configuration → Environment variables** and add `WHOP_API_KEY` with that key.
  3. Redeploy (**Deploys → Trigger deploy**).
- **Minimum:** `salesBadge.minimum` in `links.json` (default 10). A kit below it shows no badge.
- **Switching it off:** set `salesBadge.enabled` to `false`.
- **Which kits:** each one needs `whopProductId` (`prod_…`) in `products.json`. Free products are never counted.

### `/links` buttons: `src/data/links.json`

Buttons appear top to bottom in the order listed. `"style": "primary"` makes a button yellow. Use `"product"` (a slug from products.json) so the link stays in sync, or `"href"` for any other link.

### Sale banner: `src/data/site.json` → `saleBanner`

Set `"enabled": true`, the `text`, where it links (`href`) and a **real** end date (`endsAt`, Sydney time, e.g. `"2026-11-30T23:59:00+11:00"`). The banner hides itself once the end date passes, even if you forget to turn it off.

### Reviews: `src/data/reviews.json`

The "What parents say" section stays hidden until you add a review. Add only real reviews from real buyers, with their permission.

### Email sign-up form (MailerLite): `src/data/site.json` → `mailerlite.embedHtml`

In MailerLite go to **Forms → Embedded forms**, open your form and copy its **HTML code**. Paste it into `embedHtml` as one line. Until then, the footer shows a "Get the free mini mock" button instead of a form that doesn't work.

### Analytics (Cloudflare Web Analytics, free, no cookie banner): `src/data/site.json` → `analytics.cloudflareToken`

In Cloudflare go to **Analytics & Logs → Web Analytics → Add a site**, enter `nowyouknowit.com.au` and choose the JavaScript snippet option. Copy the `token` value from the snippet into `cloudflareToken`. You don't need to move your domain to Cloudflare for this.

### FAQs: `src/data/faq.json`

Questions marked `"home": true` also appear on the home page.

---

## Copy rules (built into a check)

Run `npm run build` then `npm run check:copy`. It searches every page for:

- "official", "guarantee", "at home" and "instant fail" (allowing only the required disclaimer and legal wording)
- internal links that go nowhere
- Whop links still set to a `WHOP_…` placeholder

Use `npm run check:copy -- --allow-placeholders` to skip the placeholder check before your links are ready.

**Note:** some images contain text the check can't read. The NSW kit cover's small print and the NSW 16:9 product image both say "at home". The 16:9 image isn't used on the site for that reason (it's in `src/assets/not-used/`). The cover is used, so consider updating its small print.

---

## Where things live

| Path | What it is |
|---|---|
| `src/pages/` | One file per page. `kits/[state].astro` and `guides/[state]/[guide].astro` make every product page; `guides/[state]/index.astro` makes the state guide pages. |
| `src/layouts/ProductPage.astro` | The layout for kit and guide pages (previews, what's inside, FAQ, buy bar). |
| `src/components/` | The map (`StatePicker`), quiz (`Quiz`), hero animation (`Hero`), page previews (`PreviewFan`), header and footer. |
| `src/assets/products/<slug>/` | Product covers (`cover-*`) and sample pages (`preview-*`). Add a `preview-08.png` and it appears automatically. |
| `src/styles/global.css` | Brand colours and fonts. |
| `src/pages/terms.md` etc. | The legal pages, converted word for word from the PDFs. |

## Brand colours

Brand colours come from the brand guide. Four extra text-only shades exist because the brand's gold, slate, red and green are too light to read as small text on white (they fail WCAG AA contrast):

| Token | Hex | Use |
|---|---|---|
| `gold-ink` | `#8A6200` | Small labels (kickers) on white, cloud or cream |
| `slate-ink` | `#5B6478` | Captions on white |
| `red-ink` / `green-ink` | `#C4343A` / `#1C7A4A` | "Fail" / "pass" text on white |

The brand gold, slate, red and green are still used for large text, icons, fills and anything on navy.
