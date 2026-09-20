/* FlashStore — order confirmation.

   Capture happens in the browser (see paypal.js), so PayPal never redirects
   here with an order id in the URL. paypal.js leaves a receipt in
   sessionStorage and navigates here; this reads it, shows it once, then drops
   it so a refresh cannot re-present a stale order as if it were new.

   The page is written to make sense without this script and without a receipt:
   someone who bookmarks the URL still gets useful copy. */
(function () {
  'use strict';

  var KEY = 'gsmw.receipt.v1';
  var wrap = document.querySelector('[data-receipt]');
  if (!wrap) return;

  var raw;
  try { raw = sessionStorage.getItem(KEY); } catch (e) { raw = null; }
  if (!raw) return;

  var r;
  try { r = JSON.parse(raw); } catch (e) { return; }
  if (!r || !r.id) return;

  try { sessionStorage.removeItem(KEY); } catch (e) { /* ignore */ }

  var SYMBOL = r.currencySymbol || '£';
  function money(p) { return SYMBOL + (Number(p || 0) / 100).toFixed(2); }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function row(label, value, strong) {
    var d = el('div', 'cart-totals__row' + (strong ? ' cart-totals__row--total' : ''));
    d.appendChild(el('span', null, label));
    d.appendChild(el(strong ? 'strong' : 'span', null, value));
    return d;
  }

  wrap.textContent = '';

  wrap.appendChild(el('p', 'receipt__ref', 'Order reference: ' + r.id));
  if (r.email) {
    wrap.appendChild(el('p', 'cart-note', 'PayPal has emailed a receipt to ' + r.email + '.'));
  }

  if (r.lines && r.lines.length) {
    var ul = el('ul', 'cart-lines receipt__lines');
    r.lines.forEach(function (l) {
      var li = el('li', 'cart-line');
      var body = el('div');
      body.appendChild(el('div', 'cart-line__title', l.title + (l.variant ? ' (' + l.variant + ')' : '')));
      if (l.sku) body.appendChild(el('div', 'cart-line__opt', 'SKU ' + l.sku));
      body.appendChild(el('div', 'cart-line__opt', 'Qty ' + l.qty));
      li.appendChild(body);
      li.appendChild(el('div', 'cart-line__price', money(Math.round(l.price * 100) * l.qty)));
      ul.appendChild(li);
    });
    wrap.appendChild(ul);
  }

  var totals = el('div', 'cart-totals');
  totals.appendChild(row('Items', money(r.itemPence)));
  totals.appendChild(row('Postage', r.shipPence === 0 ? 'Free' : money(r.shipPence)));
  totals.appendChild(row('Paid', money(r.totalPence), true));
  wrap.appendChild(totals);

  wrap.hidden = false;
})();
