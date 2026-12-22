// BEFORE STATE, recreated on purpose on the demo dev store. Do not use.
// A second, hand-added pixel that loads GA4 directly and sends its own purchase
// with no transaction_id. Alongside the Google Tag Manager pixel, GA4 gets every
// purchase twice and cannot tell the copies apart, so revenue doubles.

const MEASUREMENT_ID = 'G-XXXXXXXXXX';

const script = document.createElement('script');
script.async = true;
script.src = 'https://www.googletagmanager.com/gtag/js?id=' + MEASUREMENT_ID;
document.head.appendChild(script);

window.dataLayer = window.dataLayer || [];
function gtag() { window.dataLayer.push(arguments); }
gtag('js', new Date());
gtag('config', MEASUREMENT_ID, { send_page_view: false, debug_mode: true });

analytics.subscribe('checkout_completed', function (event) {
  var c = event.data.checkout;
  gtag('event', 'purchase', {
    currency: c.currencyCode,
    value: c.totalPrice ? c.totalPrice.amount : undefined
  });
});
