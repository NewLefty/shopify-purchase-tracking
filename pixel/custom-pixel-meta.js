// Shopify custom pixel: Meta pixel (browser side).
// Demo on a Shopify development store. Settings > Customer events > Add custom pixel.
// The Purchase carries eventID = Shopify order ID. n8n sends the same purchase to the
// Conversions API with event_id = the same order ID, so Meta keeps one Purchase.

const META_PIXEL_ID = 'YOUR_DATASET_ID';

!function (f, b, e, v, n, t, s) {
  if (f.fbq) return; n = f.fbq = function () {
    n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
  };
  if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0';
  n.queue = []; t = b.createElement(e); t.async = !0;
  t.src = v; s = b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t, s);
}(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

fbq('init', META_PIXEL_ID);

// Shopify IDs come as gid://shopify/Product/123; keep the number only.
function shortId(gid) {
  if (!gid) return undefined;
  return String(gid).split('/').pop();
}

function money(m) {
  return m && typeof m.amount === 'number' ? m.amount : undefined;
}

analytics.subscribe('page_viewed', function () {
  fbq('track', 'PageView');
});

analytics.subscribe('product_viewed', function (event) {
  var v = event.data.productVariant;
  fbq('track', 'ViewContent', {
    content_ids: [shortId(v.product.id)],
    content_type: 'product',
    content_name: v.product.title,
    value: v.price.amount,
    currency: v.price.currencyCode
  });
});

analytics.subscribe('product_added_to_cart', function (event) {
  var line = event.data.cartLine;
  if (!line) return;
  fbq('track', 'AddToCart', {
    content_ids: [shortId(line.merchandise.product.id)],
    content_type: 'product',
    value: line.cost.totalAmount.amount,
    currency: line.cost.totalAmount.currencyCode
  });
});

analytics.subscribe('checkout_started', function (event) {
  var c = event.data.checkout;
  fbq('track', 'InitiateCheckout', {
    content_ids: (c.lineItems || []).map(function (l) { return shortId(l.variant && l.variant.product.id); }),
    content_type: 'product',
    value: money(c.subtotalPrice),
    currency: c.currencyCode
  });
});

analytics.subscribe('checkout_completed', function (event) {
  var c = event.data.checkout;
  var lines = c.lineItems || [];
  fbq('track', 'Purchase', {
    content_ids: lines.map(function (l) { return shortId(l.variant && l.variant.product.id); }),
    content_type: 'product',
    num_items: lines.reduce(function (n, l) { return n + l.quantity; }, 0),
    value: money(c.totalPrice),
    currency: c.currencyCode
  }, { eventID: shortId(c.order && c.order.id) });
});
