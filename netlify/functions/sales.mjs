// Live "N sold" counts for the paid kits, from Whop.
//
// Served at /.netlify/functions/sales. Reads WHOP_API_KEY from Netlify's environment variables
// (Project configuration → Environment variables). The key never reaches the browser.
//
// For each paid product with a whopProductId in src/data/products.json, it asks Whop's payment
// summary (GET /api/v1/payments/summary, permission payment:basic:read) how many payments for that
// product have the substatus "succeeded", which leaves out refunded, disputed and failed payments.
//
// Netlify's CDN keeps the answer for 10 minutes, so Whop is asked at most every 10 minutes however
// many people open the links page. Counts below salesBadge.minimum (src/data/links.json) are left out.
import products from '../../src/data/products.json' with { type: 'json' };
import links from '../../src/data/links.json' with { type: 'json' };

const API = 'https://api.whop.com/api/v1/payments/summary';

const json = (body, { status = 200, cache = true } = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      // Browser: 1 minute. Netlify CDN: 10 minutes, then serve the old answer while refreshing.
      'cache-control': cache ? 'public, max-age=60' : 'no-store',
      'netlify-cdn-cache-control': cache ? 'public, durable, s-maxage=600, stale-while-revalidate=3600' : 'no-store',
    },
  });

async function soldCount(productId, key) {
  const url = new URL(API);
  url.searchParams.append('product_ids', productId);
  url.searchParams.append('groups', 'substatus');
  const res = await fetch(url, { headers: { authorization: `Bearer ${key}`, accept: 'application/json' } });
  if (!res.ok) throw new Error(`Whop ${res.status} for ${productId}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  const n = data?.groups?.substatus?.succeeded;
  return Number.isInteger(n) ? n : null;
}

export default async () => {
  const badge = links.salesBadge ?? {};
  if (badge.enabled === false) return json({ counts: {} });

  const key = process.env.WHOP_API_KEY;
  if (!key) return json({ counts: {}, note: 'WHOP_API_KEY is not set' }, { cache: false });

  const min = Number(badge.minimum ?? 10);
  const paid = products.products.filter((p) => p.whopProductId && typeof p.price === 'number' && p.price > 0);

  const counts = {};
  const errors = [];
  await Promise.all(
    paid.map(async (p) => {
      try {
        const n = await soldCount(p.whopProductId, key);
        if (n !== null && n >= min) counts[p.slug] = n;
      } catch (e) {
        errors.push(p.slug);
        console.error(e.message);
      }
    }),
  );

  // If every request failed, don't cache the empty answer for 10 minutes.
  return json({ counts, updated: new Date().toISOString() }, { cache: errors.length < paid.length });
};
