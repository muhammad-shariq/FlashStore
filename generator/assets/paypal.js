/* FlashStore — PayPal checkout. Loaded on the cart page only.

   HOW THIS WORKS, AND WHAT IT COSTS
   The site is static: there is no server, so there is nowhere to keep a client
   secret and nowhere to create an order server-side. This uses the PayPal
   JavaScript SDK v5 to create and capture the order entirely in the browser,
   authenticated only by the PUBLIC client ID. Nothing secret is involved.

   Two limits come with that, and both are deliberate choices, not oversights:

   1. actions.order.create() / actions.order.capture() are no longer shown in
      PayPal's v5 documentation and do not exist at all in SDK v6, which requires
      a server. This code therefore works today but is on a deprecated path: when
      v5 is retired it must be rewritten against a create-order/capture-order
      endpoint (a serverless function is enough).
   2. The amount is computed here, in the browser, so a determined buyer can
      alter it before approving. PayPal's own confirmation email is the
      authoritative record — the shop must check the amount it received before
      dispatching anything. The README says so too.

   Totals come from GSMWCart.totals() rather than being recalculated, so the
   figure shown on the page is always the figure sent to PayPal. */
(function () {
  'use strict';

  var cfg = window.GSMW || {};
  var PP = cfg.paypal || {};
  var CURRENCY = String(cfg.currency || 'GBP').toUpperCase();

  var host = document.querySelector('[data-paypal-buttons]');
  if (!host) return;

  var noteEl = document.querySelector('[data-paypal-note]');
  var poaEl = document.querySelector('[data-paypal-poa]');
  var Cart = window.GSMWCart;

  /* With PayPal switched off, or with no usable client ID, leave the markup
     exactly as the build rendered it: the enquiry buttons are still there. */
  if (!PP.enabled || !PP.clientId || !Cart) return;

  /* PayPal truncates these fields itself, but silently — better to cut them
     here so what the buyer sees in the PayPal window is what we intended. */
  function truncate(text, max) {
    var s = String(text || '').trim();
    return s.length > max ? s.slice(0, max - 1).trim() + '…' : s;
  }

  function note(message) {
    if (!noteEl) return;
    noteEl.textContent = message || '';
    noteEl.hidden = !message;
  }

  /* ---------------- SDK loading ---------------- */

  var sdkPromise = null;

  function loadSdk() {
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise(function (resolve, reject) {
      if (window.paypal && window.paypal.Buttons) return resolve(window.paypal);
      var s = document.createElement('script');
      s.src = 'https://www.paypal.com/sdk/js?client-id=' + encodeURIComponent(PP.clientId) +
        '&currency=' + encodeURIComponent(CURRENCY) +
        '&intent=capture&components=buttons';
      s.onload = function () {
        if (window.paypal && window.paypal.Buttons) resolve(window.paypal);
        else reject(new Error('PayPal SDK loaded but exposed no Buttons component'));
      };
      s.onerror = function () { reject(new Error('PayPal SDK could not be loaded')); };
      document.head.appendChild(s);
    });
    return sdkPromise;
  }

  /* ---------------- the order ---------------- */

  function buildOrder() {
    var lines = Cart.read();
    var t = Cart.totals(lines);

    var items = lines.map(function (l) {
      var item = {
        name: truncate(l.title + (l.variant ? ' (' + l.variant + ')' : ''), 127),
        quantity: String(l.qty),
        unit_amount: { currency_code: CURRENCY, value: Cart.decimal(Math.round(l.price * 100)) },
        category: 'PHYSICAL_GOODS',
      };
      // Omitted rather than sent empty: not every product in the catalogue has
      // a SKU, and PayPal is happier with an absent field than a blank one.
      var sku = truncate(l.sku, 127);
      if (sku) item.sku = sku;
      return item;
    });

    var unit = {
      description: truncate((cfg.storeName || 'Order') + ' — ' + items.length + ' item(s)', 127),
      amount: {
        currency_code: CURRENCY,
        value: Cart.decimal(t.totalPence),
        breakdown: {
          item_total: { currency_code: CURRENCY, value: Cart.decimal(t.itemPence) },
          shipping: { currency_code: CURRENCY, value: Cart.decimal(t.shipPence) },
        },
      },
      items: items,
    };

    return {
      purchase_units: [unit],
      application_context: { shipping_preference: 'GET_FROM_FILE', user_action: 'PAY_NOW' },
    };
  }

  /* Handed to /order-confirmed/, which has no other way to know what happened.
     sessionStorage rather than a query string: an order reference does not
     belong in a URL that might be shared or logged. */
  function saveReceipt(details, lines, t) {
    var payer = (details && details.payer) || {};
    var name = (payer.name && payer.name.given_name) || '';
    try {
      sessionStorage.setItem('gsmw.receipt.v1', JSON.stringify({
        id: details && details.id,
        name: name,
        email: payer.email_address || '',
        currencySymbol: cfg.currencySymbol || '£',
        itemPence: t.itemPence,
        shipPence: t.shipPence,
        totalPence: t.totalPence,
        lines: lines.map(function (l) {
          return { title: l.title, variant: l.variant, sku: l.sku, qty: l.qty, price: l.price };
        }),
      }));
    } catch (e) { /* private mode — the page falls back to generic copy */ }
  }

  /* ---------------- buttons ---------------- */

  var rendered = false;

  function renderButtons() {
    if (rendered) return;
    rendered = true;
    loadSdk().then(function (paypal) {
      paypal.Buttons({
        style: { layout: 'vertical', shape: 'rect', label: 'paypal' },

        createOrder: function (data, actions) {
          return actions.order.create(buildOrder());
        },

        onApprove: function (data, actions) {
          // Snapshot before capture: the cart is cleared straight after.
          var lines = Cart.read();
          var t = Cart.totals(lines);
          note('Confirming your payment — please do not close this page.');
          return actions.order.capture().then(function (details) {
            saveReceipt(details, lines, t);
            Cart.clear();
            window.location.href = '/order-confirmed/';
          }).catch(function (err) {
            // The cart is deliberately left intact here.
            note('Your payment was approved but we could not confirm it in the browser. '
              + 'Do not pay again — check your PayPal account, then contact us and we will sort it out.');
            if (window.console) console.error('PayPal capture failed', err);
          });
        },

        onCancel: function () {
          note('');
          if (Cart.toast) Cart.toast('Payment cancelled — your order is still here');
        },

        onError: function (err) {
          note('PayPal could not complete the payment. You can try again, or send us your order by WhatsApp or email instead.');
          if (window.console) console.error('PayPal error', err);
        },
      }).render(host).catch(function (err) {
        note('The PayPal buttons could not be displayed. Send us your order by WhatsApp or email instead.');
        if (window.console) console.error('PayPal render failed', err);
      });
    }).catch(function (err) {
      rendered = false;
      note('PayPal could not be reached. Send us your order by WhatsApp or email instead.');
      if (window.console) console.error(err);
    });
  }

  /* ---------------- payable or not ---------------- */

  /* Nothing priced on request is ever payable: those lines have no price, so a
     total including them would be wrong. Such a cart keeps the enquiry route. */
  function sync() {
    var lines = Cart.read();
    var payable = lines.length > 0 && !Cart.hasPoa(lines);

    host.hidden = !payable;
    if (poaEl) poaEl.hidden = !(lines.length && Cart.hasPoa(lines));

    note('');
    // The SDK is only fetched once there is something payable, so a
    // browse-only or enquiry-only visit never pays for that request.
    if (payable) renderButtons();
  }

  document.addEventListener('cart:change', sync);
  window.addEventListener('storage', function (e) { if (e.key === 'gsmw.cart.v1') sync(); });
  document.addEventListener('DOMContentLoaded', sync);
  if (document.readyState !== 'loading') sync();
})();
