<!-- HEADER & SEO BADGES -->
<div align="center">

# 🛒 FlashStore

### **The Free, Ultra-Fast, Open-Source Static E-Commerce Engine**

*A zero-subscription, FREE hosting, Jamstack alternative to Shopify, WooCommerce, and Magento.*

[![Live Demo](https://img.shields.io/badge/Live_Demo-Click_Here-brightgreen?style=for-the-badge&logo=digitalocean)](https://flashstore-lulze.ondigitalocean.app/)
[![Deploy on Green Cloud](https://img.shields.io/badge/Deploy-Green_Cloud_Credits-00b4d8?style=for-the-badge&logo=digitalocean)](https://m.do.co/c/1ad0580cc142)
[![Hire Me](https://img.shields.io/badge/Available_for_Hire-Contact_Me-blue?style=for-the-badge&logo=mail.ru)](#-need-customization-or-professional-deployment)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Lighthouse Score](https://img.shields.io/badge/Lighthouse-100%2F100-brightgreen.svg)]()
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

[🌐 View Live Demo Store](https://flashstore-lulze.ondigitalocean.app/) • [📖 Quick Start](#-quick-start) • [💼 Hire for Custom Work](#-need-customization-or-professional-deployment)

</div>

---

## 🚀 Overview

**FlashStore** is an open-source static site e-commerce generator designed to eliminate recurring SaaS fees while delivering sub-second load times and production-ready SEO. Built on a modern Jamstack architecture, it lets merchants host fully functional online stores on free static edge networks like DigitalOcean, Vercel, Netlify, or GitHub Pages.

### Why FlashStore?
* **💰 $0 Lifetime Hosting:** No monthly subscriptions, database servers, or plugin fees.
* **⚡ 100/100 Lighthouse Performance:** Pre-rendered HTML pages yield faster response times and improved conversion rates.
* **🔍 Built-in E-Commerce SEO:** Dynamic Schema.org structured data, XML sitemap generation, Open Graph tags, and SSR routing.
* **🔒 Zero Server Vulnerabilities:** No PHP backend or database connections means immune to SQL injections and backend exploits.

<a href="https://www.youtube.com/watch?v=CjtW_Y1sgF4" target="_blank">
  <img src="https://img.youtube.com/vi/CjtW_Y1sgF4/0.jpg" alt="FlashStore Demo" width="400" />
</a>
---

## 📊 Feature Comparison Matrix

| Feature | **FlashStore** | **Shopify** | **WooCommerce** |
| :--- | :--- | :--- | :--- |
| **Monthly Cost** | **$0** (Free Hosting) | $39+/month | $15–$50/month |
| **Hosting Requirement** | Static / Edge | SaaS (Locked) | Node/PHP + MySQL |
| **Lighthouse Speed Score** | **98–100** | ~65–80 | ~40–70 |
| **SEO Optimization** | Pre-rendered Static JSON-LD | Basic / App-dependent | Plugin-dependent |
| **Database Needed** | ❌ No | Hosted | ✅ Yes |

---

## ⚡ Quick Start

### Prerequisites
Make sure you have **Node.js 18+** installed on your system.

### Installation & Local Setup

The Shopify store migrated to a static site, plus a local admin for running it.

- **`web/`** — the generated static site. Committed to the repository and served
  as-is by DigitalOcean App Platform. No cloud build step, so `git push` is the
  entire deployment.
- **`data/store.db`** — SQLite, and the **source of truth** for the catalogue.
  Also committed, so the repository is a complete backup.
- **`backend/`** — the admin, which runs on your own machine only.
- **`generator/`** — turns the database into `web/`. The only thing that writes
  `web/`, apart from the image pipeline, which owns `web/assets/products/`.

Nothing in `web/` should ever be edited by hand: the next publish overwrites it.

---

## Getting started

```bash
npm install          # Node 20 or newer
npm run admin        # http://localhost:4000
```

The catalogue is already imported, so the admin works immediately.

To preview the generated site:

```bash
npm run serve        # http://localhost:4300
```

> **Not port 5000.** On macOS, Control Center's AirPlay Receiver listens on
> `*:5000` and answers every request with **HTTP 403**, which looks exactly like
> a broken site. `npm run serve` uses 4300 and steps forward if that is busy,
> printing the port it settled on. (You can also free 5000 via System Settings →
> General → AirDrop & Handoff → AirPlay Receiver, but there is no need.)

The two servers are independent — run them in separate terminals and leave them
running. If `npm run admin` reports that port 4000 is in use, the admin is
already running: open it rather than starting a second copy, since both would be
writing to the same database. To run it elsewhere, use `PORT=4001 npm run admin`.

| Command | What it does |
|---|---|
| `npm run admin` | The admin UI on `localhost:4000`. |
| `npm run build` | Regenerate `web/` from the database, then run the SEO checks. |
| `npm run serve` | Serve `web/` on `localhost:4300` the way DigitalOcean will. |
| `npm run paypal:check` | Verify the PayPal client ID, environment and postage settings. |
| `npm run import` | Re-read the Shopify CSV. Keeps your edits (see below). |
| `npm run images` | Download and process any images not yet on disk. Resumable. |
| `npm run images:optimize` | Fill in missing derivatives (e.g. after a new size is added) from what is already on disk — no network. |
| `npm run categorize` | Re-derive category assignments. Additive — never removes your changes. |
| `npm run setup` | All of the above, in order. Only needed on a fresh clone. |

## What the build does for performance

Everything below happens during `npm run build` — there is no runtime to tune.

* **The stylesheet is inlined.** `generator/assets/site.css` is minified
  (`generator/lib/minify.js`) and written straight into every page's `<head>`,
  so nothing blocks the first paint. It is still published at
  `/assets/site.css` for debugging, just not linked.
* **One script for the whole site.** `cart.js` and `search.js` are concatenated
  into `/assets/app.js`; page-specific scripts stay separate. All are deferred.
* **Four image derivatives** per photo — 300, 500, 800 and 1200 px WebP — and
  every `<img>` gets a `srcset` plus a `sizes` that describes the *painted* box
  (the media boxes are `object-fit: contain` with padding, and portrait photos
  paint narrower still, so `sizes` is scaled by the image's aspect ratio).
  Dropping the 800 px step saves ~16 MB in the repository at the cost of
  serving the 1200 px file to product pages: remove it from `SIZES` in
  `backend/lib/images.js` and delete the `*-800.webp` files.
* **The LCP image is preloaded** on product and listing pages, with the same
  `imagesrcset`/`imagesizes` as the `<img>` so the hint cannot cause a second
  download.

One thing the build cannot fix: App Platform serves static files with a fixed
`max-age=10`, which Lighthouse reports as *use efficient cache lifetimes*. See
the note in `.do/app.yaml` for the two ways around it.

## The daily loop

1. **Edit** in the admin — products, categories, settings, page copy.
2. **Publish** (`/publish` → *Generate*) rewrites `web/` and runs the SEO checks.
   This is local; the live site has not changed yet.
3. **Push** (`/publish` → *Commit & push*) commits and pushes, which triggers the
   DigitalOcean deploy.

Generate and push are separate on purpose: saving a product can never deploy the
site by accident.

Then in DigitalOcean: **Apps → Create App → GitHub**, pick the repository, and
choose **Static Site** with output directory `web`. Or edit
`.do/app.yaml` (replace `<YOUR-GITHUB-USERNAME>`) and run
`doctl apps create --spec .do/app.yaml`.

After the domain is live, set **Site URL** in the admin Settings to the real
domain and publish again — canonical URLs, sitemaps and structured data all
derive from it.

---

## Before you go live

The site is complete and correct, but five things need your input. The publish
step warns about each of them until they are done.

1. **Contact details** — Settings → *Contact & ordering*. The WhatsApp number is
   `44XXXXXXXXXX` until you change it, and until then the "Send order on
   WhatsApp" button cannot work. No phone number or address is published as
   structured data while the placeholders are in place, because publishing
   invented contact details as machine-readable facts is worse than publishing
   none.
2. **Shipping, returns and warranty terms** — Settings → *Page copy*. Anything in
   `[[double brackets]]` is a placeholder awaiting a real answer: dispatch
   cut-off, carriers and prices, returns window, warranty period, company
   details.
3. **Site URL** — Settings → *Store*. Must be the real domain before launch.
4. **Social links** — Settings → *Social links*. These become the
   `Organization.sameAs` links, which is how search engines connect the site to
   your profiles.
5. **Payments** — Settings → *PayPal*. Optional: leave it off and orders reach
   you by WhatsApp or email. If you do switch it on, you must move it out of the
   sandbox before launch, or the checkout will look like it works while taking
   no money at all. Run `npm run paypal:check` and see
   [Taking payments with PayPal](#taking-payments-with-paypal).

---

## How ordering works

A visitor builds an order in their browser (`localStorage` only — nothing is
sent anywhere until they act). From the cart they can either:

* **Pay with PayPal**, if you have set it up — see below. The payment is taken
  by PayPal; no card details ever touch this site.
* **Send you the order** as a WhatsApp message or an email. You reply confirming
  availability, postage and the total.

The enquiry route is not a fallback — it is the only route for the products you
have not priced. Anything showing *Enquire for price* has no price to total, so
those orders always come to you as an enquiry.

## Taking payments with PayPal

Off by default. Turn it on in **Settings → PayPal** in the admin, then publish.

### How it works, and two things you must know

`web/` is static HTML on a CDN — there is no server, and nothing here can keep a
secret. So checkout uses the PayPal JavaScript SDK to create and capture the
order **in the browser**, authenticated by your **client ID**, which is a public
value designed to be readable in the page source. You never need a client
secret, and you should never put one in this repository.

That buys a real checkout with no backend. It costs two things, and you should
decide they are acceptable before you switch it on:

1. **The amount is calculated in the browser, so it can be tampered with.**
   Someone technical can alter the total before approving the payment. PayPal's
   own confirmation email is the authoritative record of what you were actually
   paid. **Check the amount you received before you dispatch anything.** This is
   the one operational habit this integration requires.
2. **It is built on a deprecated pattern.** Browser-side order creation is no
   longer in PayPal's v5 documentation and does not exist in their SDK v6, which
   requires a server. It works today, but when PayPal retires v5 this will need
   rewriting against a small create-order/capture-order endpoint — a serverless
   function is enough. The reasoning is written into
   `generator/assets/paypal.js` so whoever picks it up next has the context.

If neither is acceptable for your business, keep PayPal off and use the WhatsApp
and email route, which is what the site does out of the box.

### Try it in the sandbox first

The store ships pointing at PayPal's sandbox, so **no real money can move** and
you can test before creating any account. With payments enabled and the sandbox
client ID left blank, it falls back to `sb`, PayPal's shared test ID — enough to
see the real buttons and complete a simulated payment:

```bash
npm run admin        # Settings → PayPal → tick "Accept PayPal payments", Save
npm run build
npm run serve        # http://localhost:4300/cart/
```

Add something to the cart and pay with an official PayPal sandbox test card —
any future expiry date and any 3-digit CVV (4 for American Express):

| Card | Number |
|---|---|
| Visa | `4012000033330026` |
| Mastercard | `2223000048400011` |
| American Express | `371449635398431` |

A **Test mode** notice sits on the cart page for as long as you are in the
sandbox, so you cannot mistake it for a live checkout.

### Then use your own sandbox account

The shared `sb` ID is fine for seeing that the buttons work, but it pays into
nobody's account, so you cannot inspect the order afterwards. For that you need
your own:

1. Sign in at [developer.paypal.com/dashboard](https://developer.paypal.com/dashboard/applications/sandbox).
2. Go to **Apps & Credentials** and make sure the **Sandbox** toggle is selected.
3. Use the **Default Application**, or select **Create App**.
4. Copy the **Client ID**. **Not** the secret — you do not need it, and pasting
   it anywhere in this repository would commit it.
5. Paste it into **Settings → PayPal → Sandbox client ID**, save, and
   `npm run build`.

Creating an app also generates a paired pair of test accounts,
`sb-…@business.example.com` (you, the seller) and `sb-…@personal.example.com`
(the buyer). Use the personal one to pay by PayPal login rather than by test
card; its password is under **Testing Tools → Sandbox accounts**. There is no
universal test login — every developer account gets its own. Payments then show
up in the sandbox business account, where you can check the total and the
delivery address exactly as you would in production.

### Going live

You need a PayPal **Business** account; personal accounts cannot accept
payments this way.

1. In the developer dashboard, switch **Apps & Credentials** from Sandbox to
   **Live** and create an app there.
2. Paste that **Client ID** into **Settings → PayPal → Live client ID**.
3. Tick **Use live PayPal (real money)** and save.
4. Verify, then publish:

```bash
npm run paypal:check   # asks PayPal whether it accepts your client ID
npm run build
```

Then commit and push as usual. Finally, **place one small real order yourself
and refund it** from your PayPal account. It is the only way to confirm the
money arrives where you expect, and it takes two minutes.

### Postage

**Settings → PayPal** has a flat postage rate and an optional free-postage
threshold. Whatever you set is shown on the product pages and the cart, and is
charged as a separate shipping line in the PayPal order, so the buyer sees a
final total rather than "we will confirm postage later". Set postage to `0` if
your prices already include it.

PayPal collects the delivery address during checkout — it is on the payment in
your PayPal account, so there is no address form on this site to maintain.

### If something is wrong

`npm run paypal:check` reads your settings, asks PayPal whether it accepts the
client ID, warns if you are still in sandbox on a real domain, and flags
postage settings that cannot do what they look like they do. It exits non-zero
on anything that would actually break checkout, so it is safe to use in a
pre-deploy script.

## SEO and AI discoverability

Everything is rendered at build time. No content anywhere on the site depends on
JavaScript, because most AI crawlers do not run it — JS only powers the cart,
search, gallery and PayPal checkout.

- **Structured data** on every page: `Organization`, `WebSite` + `SearchAction`,
  `BreadcrumbList`, and per product a `Product` with `Offer`/`AggregateOffer`,
  `itemCondition`, and `isAccessoryOrSparePartFor` listing every compatible
  model. Products with no price publish **no** `Offer`, so no page ever claims
  £0.00.
- **Compatibility as data.** Each product lists the exact handsets and
  manufacturer part numbers it fits (`SM-G970F` as well as `Galaxy S10e`), in a
  table on the page and in the structured data. This is the single most valuable
  field in the catalogue — it is what lets a customer or an assistant confirm a
  part fits.
- **AI-facing files**: `robots.txt` explicitly allows the AI crawlers,
  `llms.txt` indexes the site, `llms-full.txt` is the whole catalogue as
  markdown, `products.json` is the machine-readable catalogue, and
  `feeds/google-merchant.xml` can be submitted to Google Merchant Center for
  free Shopping listings.
- **A build-time linter** fails the build on a duplicate title, a missing
  description, an image without `alt`, more than one `h1`, a broken internal
  link or invalid JSON-LD. It is there so a well-meaning edit a year from now
  cannot quietly undo any of this.

Each product also carries an **SEO score** in the admin listing the specific
gaps, so the catalogue can be improved a few products at a time.

---

## 🛠️ Need Customization or Professional Deployment?

Need help tailoring **FlashStore** to your business, setting up payment gateways, or migrating from Shopify/WooCommerce? I am available for freelance work and technical consultation!

### 💼 Services Offered:
* **Custom Store Setup & Deployment:** Full deployment to DigitalOcean, Vercel, Netlify, or custom domain.
* **Custom Features & Integrations:** Payment gateway setup (Stripe, PayPal), custom UI design, or CRM integrations.
* **Store Migration:** Exporting and converting your existing Shopify or WooCommerce product catalogs.

### 📬 Get in Touch:
* **Email:** [shariq2k@yahoo.com](mailto:shariq2k@yahoo.com)
* **LinkedIn:** [linkedin.com/in/muhammadshariqshaikh](https://linkedin.com/in/muhammadshariqshaikh)
* **Website / Portfolio:** [techvisionar.com](https://techvisionar.com)

> 💡 *Open for freelance projects, contract roles, custom e-commerce builds and system integrations.*