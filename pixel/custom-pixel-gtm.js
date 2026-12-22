// Shopify custom pixel: Google Tag Manager with GA4 ecommerce events.
// Demo on a Shopify development store. Paste into Settings > Customer events > Add custom pixel.
// Pattern follows Shopify's GTM custom pixel tutorial; the ecommerce objects use GA4's field names.
// Replace GTM-XXXXXXX with the container ID.

const GTM_ID = 'GTM-XXXXXXX';

window.dataLayer = window.dataLayer || [];
function gtag() { window.dataLayer.push(arguments); }

// Consent: a dev store demo with no real visitors. A live store must follow its own consent setup.
gtag('consent', 'default', {
  ad_storage: 'granted',
  analytics_storage: 'granted',
  ad_user_data: 'granted',
  ad_personalization: 'granted'
});

// The pixel runs in a sandbox, so the real page URL comes from Shopify's init context.
window.dataLayer.push({
  page_location: init.context.document.location.href,
  page_title: init.context.document.title
});

(function (w, d, s, l, i) {
  w[l] = w[l] || [];
  w[l].push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
  var f = d.getElementsByTagName(s)[0], j = d.createElement(s), dl = l != 'dataLayer' ? '&l=' + l : '';
  j.async = true;
  j.src = 'https://www.googletagmanager.com/gtm.js?id=' + i + dl;
  f.parentNode.insertBefore(j, f);
})(window, document, 'script', 'dataLayer', GTM_ID);

// Shopify IDs come as gid://shopify/Order/123; keep the number only.
function shortId(gid) {
  if (!gid) return undefined;
  return String(gid).split('/').pop();
}

function money(m) {
  return m && typeof m.amount === 'number' ? m.amount : undefined;
}

function itemFromVariant(variant, quantity, price) {
  if (!variant) return null;
  return {
    item_id: variant.sku || shortId(variant.product && variant.product.id),
    item_name: variant.product ? variant.product.title : variant.title,
    item_variant: variant.title,
    item_brand: variant.product ? variant.product.vendor : undefined,
    item_category: variant.product ? variant.product.type : undefined,
    price: price !== undefined ? price : money(variant.price),
    quantity: quantity || 1
  };
}

function checkoutItems(checkout) {
  return (checkout.lineItems || []).map(function (line) {
    var unit = line.finalLinePrice && line.quantity ? line.finalLinePrice.amount / line.quantity : undefined;
    return itemFromVariant(line.variant, line.quantity, unit);
  }).filter(Boolean);
}

function couponFrom(checkout) {
  var codes = (checkout.discountApplications || [])
    .filter(function (d) { return d.type === 'DISCOUNT_CODE'; })
    .map(function (d) { return d.title; });
  return codes.length ? codes.join(',') : undefined;
}

function push(eventName, payload) {
  window.dataLayer.push({ ecommerce: null }); // clear the previous ecommerce object
  window.dataLayer.push(Object.assign({ event: eventName }, payload));
}

analytics.subscribe('page_viewed', function (event) {
  push('shopify_page_view', {
    page_location: event.context.document.location.href,
    page_title: event.context.document.title
  });
});

analytics.subscribe('product_viewed', function (event) {
  var v = event.data.productVariant;
  push('view_item', {
    ecommerce: {
      currency: v.price.currencyCode,
      value: v.price.amount,
      items: [itemFromVariant(v, 1)]
    }
  });
});

analytics.subscribe('product_added_to_cart', function (event) {
  var line = event.data.cartLine;
  if (!line) return;
  push('add_to_cart', {
    ecommerce: {
      currency: line.cost.totalAmount.currencyCode,
      value: line.cost.totalAmount.amount,
      items: [itemFromVariant(line.merchandise, line.quantity, money(line.merchandise.price))]
    }
  });
});

analytics.subscribe('checkout_started', function (event) {
  var c = event.data.checkout;
  push('begin_checkout', {
    ecommerce: {
      currency: c.currencyCode,
      value: money(c.subtotalPrice),
      coupon: couponFrom(c),
      items: checkoutItems(c)
    }
  });
});

analytics.subscribe('payment_info_submitted', function (event) {
  var c = event.data.checkout;
  push('add_payment_info', {
    ecommerce: {
      currency: c.currencyCode,
      value: money(c.subtotalPrice),
      coupon: couponFrom(c),
      items: checkoutItems(c)
    }
  });
});

analytics.subscribe('checkout_completed', function (event) {
  var c = event.data.checkout;
  push('purchase', {
    user_email: c.email || undefined, // used by Google Ads enhanced conversions (Google hashes it)
    ecommerce: {
      transaction_id: shortId(c.order && c.order.id),
      currency: c.currencyCode,
      value: money(c.totalPrice),
      tax: money(c.totalTax),
      shipping: c.shippingLine ? money(c.shippingLine.price) : 0,
      coupon: couponFrom(c),
      items: checkoutItems(c)
    }
  });
});
