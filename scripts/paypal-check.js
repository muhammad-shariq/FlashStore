#!/usr/bin/env node
'use strict';
/**
 * Checks the PayPal configuration before you rely on it.
 *
 *   node scripts/paypal-check.js
 *
 * Creating a PayPal account, generating a client ID and enabling live payments
 * all happen in PayPal's dashboard behind a login, so none of that can be
 * automated from here. What can be automated is catching the mistakes people
 * actually make: a client ID that PayPal does not accept, a store still in
 * sandbox on a real domain, or postage settings that cannot be satisfied.
 *
 * Only the PUBLIC client ID is used. This script never asks for, reads or
 * transmits a client secret, because the browser-side integration needs none.
 */
const db = require('../backend/db');
const { loadSettings } = require('../generator/lib/data');

/* The currencies the JavaScript SDK accepts. Anything else and the buttons
   fail at runtime with a currency error that is hard to trace back here. */
const SDK_CURRENCIES = [
  'AUD', 'BRL', 'CAD', 'CZK', 'DKK', 'EUR', 'GBP', 'HKD', 'HUF', 'ILS', 'JPY',
  'MYR', 'MXN', 'NZD', 'NOK', 'PHP', 'PLN', 'RUB', 'SGD', 'SEK', 'CHF', 'THB', 'USD',
];

const problems = [];
const warnings = [];
const notes = [];

function fail(msg) { problems.push(msg); }
function warn(msg) { warnings.push(msg); }
function note(msg) { notes.push(msg); }

async function checkClientId(clientId, currency) {
  const url = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}`
    + `&currency=${encodeURIComponent(currency)}&intent=capture&components=buttons`;
  try {
    const res = await fetch(url, { headers: { accept: 'application/javascript' } });
    const body = await res.text();
    /* An unrecognised client ID is an HTTP 400 whose body is a one-line
       `throw new Error("SDK Validation error: ...")`. Do NOT scan a successful
       response for words like "invalid client id": the real 400 KB SDK bundle
       contains that phrase among its own internal error strings, which reads as
       a rejection when it is nothing of the kind. */
    if (!res.ok) {
      const m = body.match(/SDK Validation error: '([^']+)'/);
      return { ok: false, reason: m ? m[1] : `PayPal returned HTTP ${res.status}: ${body.slice(0, 160).trim()}` };
    }
    if (body.length < 10000) {
      return { ok: false, reason: `PayPal returned HTTP 200 but only ${body.length} bytes, which is not the SDK` };
    }
    return { ok: true, bytes: body.length };
  } catch (err) {
    return { ok: false, reason: `could not reach PayPal (${err.message})` };
  }
}

async function main() {
  const conn = db.open();
  const settings = loadSettings(conn);
  const pp = settings.paypal || {};
  const currency = (settings.currency || 'GBP').toUpperCase();
  const symbol = settings.currencySymbol || '';
  const env = pp.live ? 'LIVE' : 'sandbox';
  const configured = pp.live
    ? String(pp.clientIdLive || '').trim()
    : String(pp.clientIdSandbox || '').trim();
  const clientId = pp.live ? configured : (configured || 'sb');

  console.log('PayPal configuration');
  console.log('────────────────────');
  console.log(`  Accept payments   ${pp.enabled ? 'on' : 'OFF — the cart is enquiry-only'}`);
  console.log(`  Environment       ${env}`);
  console.log(`  Client ID         ${clientId ? `${clientId.slice(0, 12)}… (${clientId.length} chars)` : '(none set)'}`
    + (!pp.live && !configured ? "  ← PayPal's shared 'sb' test ID" : ''));
  console.log(`  Currency          ${currency}`);
  console.log(`  Postage           ${pp.postage > 0 ? symbol + pp.postage.toFixed(2) : 'none (included in prices)'}`);
  console.log(`  Free postage over ${pp.freeOver > 0 ? symbol + pp.freeOver.toFixed(2) : 'never'}`);
  console.log('');

  /* ---- configuration sanity ---- */

  if (pp.enabled && !clientId) {
    fail(`payments are on and the environment is ${env}, but no ${pp.live ? 'live' : 'sandbox'} client ID is set — the buttons cannot render`);
  }
  if (!pp.enabled) {
    note('payments are off, so none of the below affects the live site yet — turn them on in the admin Settings page');
  }
  if (!SDK_CURRENCIES.includes(currency)) {
    fail(`currency ${currency} is not one the PayPal JavaScript SDK accepts (${SDK_CURRENCIES.join(', ')})`);
  }

  const site = String(settings.siteUrl || '');
  const looksLive = site && !/localhost|127\.0\.0\.1|example\.(com|org)/i.test(site);
  if (pp.enabled && !pp.live && looksLive) {
    warn(`the store is in SANDBOX but Site URL is ${site} — buyers there would go through a checkout that takes no real money`);
  }
  if (pp.live && !configured) {
    fail("live mode is on but the live client ID is empty — there is no sandbox fallback in live mode");
  }
  if (pp.live) {
    warn('live mode moves real money. Place one small real order and refund it before announcing the store.');
  }

  /* ---- postage sanity ---- */

  if (pp.freeOver > 0 && pp.postage === 0) {
    warn('a free-postage threshold is set but postage is already 0, so the threshold does nothing');
  }
  if (pp.freeOver > 0 && pp.freeOver <= pp.postage) {
    warn(`free postage over ${symbol}${pp.freeOver.toFixed(2)} is below the postage charge itself — nearly every order ships free`);
  }
  if (pp.enabled) {
    const row = conn.prepare(
      "SELECT MIN(price) AS min FROM variants v JOIN products p ON p.id = v.product_id WHERE p.status = 'active' AND v.price > 0",
    ).get();
    if (row && row.min && pp.freeOver > 0 && pp.freeOver < row.min) {
      warn(`free postage starts at ${symbol}${pp.freeOver.toFixed(2)}, below the cheapest item (${symbol}${Number(row.min).toFixed(2)}) — every order ships free`);
    }
  }

  /* ---- does PayPal accept the client ID? ---- */

  if (clientId) {
    process.stdout.write(`Asking PayPal whether it accepts this client ID… `);
    const res = await checkClientId(clientId, SDK_CURRENCIES.includes(currency) ? currency : 'GBP');
    console.log(res.ok ? `yes (SDK served, ${res.bytes} bytes)` : 'NO');
    if (!res.ok) fail(`PayPal rejected the client ID: ${res.reason}`);
    console.log('');
  }

  /* ---- report ---- */

  for (const p of problems) console.log(`  ✗ ${p}`);
  for (const w of warnings) console.log(`  ! ${w}`);
  for (const n of notes) console.log(`  · ${n}`);
  if (!problems.length && !warnings.length) console.log('  ✓ nothing to flag');
  console.log('');

  if (!pp.live) {
    console.log('Sandbox test cards — any future expiry date, any 3-digit CVV (4 for Amex):');
    console.log('  Visa              4012000033330026');
    console.log('  Mastercard        2223000048400011');
    console.log('  American Express  371449635398431');
    console.log('');
    console.log('To pay with a sandbox PayPal login instead of a card, use the');
    console.log('sb-…@personal.example.com account from developer.paypal.com →');
    console.log('Testing Tools → Sandbox accounts. Each developer account has its own.');
    console.log('');
  }

  console.log('Remember: the amount is calculated in the browser, so the total in');
  console.log("PayPal's email is the authoritative one. Check it before you dispatch.");

  if (problems.length) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
