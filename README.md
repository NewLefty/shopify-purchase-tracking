# Shopify purchase tracking: GA4, Google Ads and Meta Conversions API

**Demo, not production.** Built and tested on December 20 and 21, 2026 on a Shopify development store ("Ridgeline Snowboards", Shopify's sample snowboard products) with Shopify's test payment gateway. 6 test orders, no real customers and no real revenue.

The most common complaint from Shopify store owners about tracking: GA4, Google Ads and Meta don't match the orders in Shopify. This demo recreates one common cause on purpose, then fixes it.

## Before (recreated on purpose)

- A second, hand-added GA4 pixel ([`pixel/before-old-gtag-pixel.js`](pixel/before-old-gtag-pixel.js)) sent every purchase again, with no `transaction_id`.
- GA4 couldn't tell the copies apart: **2 purchase events for each order** (GA4 Realtime, orders #1001 and #1002).
- Meta only got purchases from the browser pixel.

## After

- **One Shopify custom pixel loads Google Tag Manager** ([`pixel/custom-pixel-gtm.js`](pixel/custom-pixel-gtm.js)). It subscribes to Shopify's standard events and pushes GA4-style ecommerce objects: `view_item`, `add_to_cart`, `begin_checkout`, `add_payment_info` and `purchase` with `transaction_id`, value, tax, shipping, coupon and items.
- **Tag Manager** ([`gtm/container-import.json`](gtm/container-import.json), [`gtm/google-ads-addon-import.json`](gtm/google-ads-addon-import.json)) sends the GA4 events and a Google Ads purchase conversion with value, order ID and the customer's email for enhanced conversions. Automatic page views are off, because inside Shopify's pixel sandbox they'd carry the sandbox URL; a `page_view` is sent from Shopify's `page_viewed` event instead.
- **Meta, browser side:** a second custom pixel ([`pixel/custom-pixel-meta.js`](pixel/custom-pixel-meta.js)) sends PageView, ViewContent, AddToCart, InitiateCheckout and Purchase, with `eventID` set to the Shopify order ID on the purchase.
- **Meta, server side:** an n8n workflow ([`n8n/shopify-orders-paid-to-meta-capi.json`](n8n/shopify-orders-paid-to-meta-capi.json)) receives Shopify's order payment webhook, checks Shopify's HMAC signature (an unsigned request gets a 401), hashes the email, and sends a Purchase to the Conversions API with `event_id` = the same order ID. Meta matches browser and server copies on event name plus event ID.

![The n8n workflow: Shopify webhook, signature check, 200 or 401, hash email, build the Meta event, send to the Conversions API](docs/images/n8n-workflow.png)

## Test orders

| Order | Total | Setup | GA4 purchases | Meta |
|---|---|---|---|---|
| #1001 | $885.95 | Before | 2 | Not set up yet |
| #1002 | $699.95 | Before | 2 | Browser pixel only (n8n not on yet) |
| #1003 | $1,910.95 | After, 2 items | 1 | Browser + server, same order ID |
| #1004 | $671.96 | After, 10% discount + $15 shipping | 1 | Server copy received |
| #1005 | $749.95 | After | 1 | Browser + server, same order ID |
| #1006 | $600.00 | After, placed on a phone | 1 | Server copy received |

GA4 counts come from the Realtime report through the GA4 Data API. The next day, GA4's standard report (purchase events by transaction ID, Dec 20 to 22) showed each of the 6 order IDs once at the exact Shopify amount, $5,518.76 in total, plus 2 purchases with no transaction ID worth $1,585.90: the duplicates of #1001 and #1002 from the before pixel. GA4 total $7,104.66. Meta results come from Events Manager Test events and the Conversions API's own replies (`events_received: 1` for every server event).

![Meta Test events: browser and server copies of order #1005 with the same event ID; the server copy's value, currency and match keys](docs/images/meta-1005-detail.png)

![Meta Test events: the browser copy of order #1004 marked Deduplicated](docs/images/meta-list-dedup.png)

## What this does not show

- **Google Ads conversions.** Google Ads only records a conversion that follows an ad click. Test orders have no ad click, so the account shows none, which is expected. The tag is in the published container; its firing wasn't captured independently.
- **Meta deduplication on every order.** Test events marked the duplicate copy "Deduplicated" on some orders and showed both copies as "Processed" on others, even with matching IDs. Both copies always carried the order ID.
- **Meta click ID on the server copy.** Shopify's order webhook doesn't carry `fbp` or `fbc`, so the server event matches on hashed email, IP and browser only.
- **Page views.** The before state also counted 3 page views per page load. With GA4 Enhanced measurement turned off, pages still counted 2 on the test day while Google kept serving the old setting, so that fix isn't claimed here.

## Why n8n for Meta and not Shopify's Facebook app

On a real store, Shopify's Facebook & Instagram app is often the simpler way to get the Conversions API. On a development store it can't be installed until the store owner verifies their identity with Shopify, so this demo sends the server events itself. That also makes the matching key (the order ID) explicit and easy to check.

## Setup notes

- GA4 measurement ID, Tag Manager container ID, Google Ads conversion ID and label, Meta dataset ID and store domain are placeholders in every file.
- Secrets live only in n8n credentials: a Crypto credential with the Shopify webhook signing secret and a Facebook Graph API credential with the Conversions API token.
- `test_event_code` in the n8n workflow routes server events to Events Manager's Test events tab. Clear it for live traffic.

![Google Tag Manager tags: Conversion Linker, GA4 ecommerce events, Google tag, GA4 page_view, Google Ads purchase conversion](docs/images/gtm-tags.png)
