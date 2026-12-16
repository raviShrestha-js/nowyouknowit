// Click report for the dashboard (src/pages/dashboard.astro).
//
// GET /.netlify/functions/clicks?from=YYYY-MM-DD&to=YYYY-MM-DD&group=day|week|month|year[&link=<href>][&page=<path>]
// Header: Authorization: Bearer <DASHBOARD_PASSWORD>   (set in Netlify → Environment variables)
//
// Returns the total, a time series (empty periods filled with 0), clicks per link and per page,
// plus every link/page seen in the range (for the filter menus). Dates are Sydney time; weeks start Monday.
import { getStore } from '@netlify/blobs';
import { timingSafeEqual, createHash } from 'node:crypto';
import { STORE, parseKey, sydneyDate } from '../shared/clicks.mjs';

const DAY = 86400000;
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const toUTC = (s) => new Date(`${s}T00:00:00Z`);
const fmt = (d) => d.toISOString().slice(0, 10);

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const same = (a, b) => {
  const ha = createHash('sha256').update(String(a)).digest();
  const hb = createHash('sha256').update(String(b)).digest();
  return timingSafeEqual(ha, hb);
};

/** The bucket a YYYY-MM-DD date falls in. */
export function bucketOf(date, group) {
  if (group === 'year') return date.slice(0, 4);
  if (group === 'month') return date.slice(0, 7);
  if (group === 'week') {
    const d = toUTC(date);
    const dow = (d.getUTCDay() + 6) % 7; // Monday = 0
    return fmt(new Date(d.getTime() - dow * DAY));
  }
  return date;
}

/** Every bucket from `from` to `to`, in order, so quiet periods show as 0. */
export function allBuckets(from, to, group) {
  const out = [];
  const seen = new Set();
  for (let t = toUTC(from).getTime(); t <= toUTC(to).getTime(); t += DAY) {
    const b = bucketOf(fmt(new Date(t)), group);
    if (!seen.has(b)) {
      seen.add(b);
      out.push(b);
    }
  }
  return out;
}

const monthsBetween = (from, to) => {
  const out = [];
  let [y, m] = from.slice(0, 7).split('-').map(Number);
  const [ty, tm] = to.slice(0, 7).split('-').map(Number);
  while (y < ty || (y === ty && m <= tm)) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
};

/** Builds the report from parsed clicks. Exported for tests. */
export function report(clicks, { from, to, group, link, page }) {
  const inRange = clicks.filter((c) => c.date >= from && c.date <= to);
  const allLinks = new Map();
  const allPages = new Set();
  for (const c of inRange) {
    if (!allLinks.has(c.href)) allLinks.set(c.href, c.label);
    allPages.add(c.page);
  }
  const rows = inRange.filter((c) => (!link || c.href === link) && (!page || c.page === page));

  const series = new Map(allBuckets(from, to, group).map((b) => [b, 0]));
  const links = new Map();
  const pages = new Map();
  for (const c of rows) {
    const b = bucketOf(c.date, group);
    series.set(b, (series.get(b) || 0) + 1);
    const l = links.get(c.href) || { href: c.href, label: c.label, count: 0 };
    l.count++;
    if (c.label) l.label = c.label;
    links.set(c.href, l);
    pages.set(c.page, (pages.get(c.page) || 0) + 1);
  }
  return {
    from,
    to,
    group,
    total: rows.length,
    series: [...series].map(([bucket, count]) => ({ bucket, count })),
    links: [...links.values()].sort((a, b) => b.count - a.count),
    pages: [...pages].map(([page, count]) => ({ page, count })).sort((a, b) => b.count - a.count),
    allLinks: [...allLinks].map(([href, label]) => ({ href, label })).sort((a, b) => (a.label || a.href).localeCompare(b.label || b.href)),
    allPages: [...allPages].sort(),
  };
}

export default async (req) => {
  const password = process.env.DASHBOARD_PASSWORD;
  if (!password) return json({ error: 'DASHBOARD_PASSWORD is not set in Netlify yet.' }, 503);
  const given = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!given || !same(given, password)) return json({ error: 'Wrong password.' }, 401);

  const q = new URL(req.url).searchParams;
  const today = sydneyDate().date;
  const to = isDate(q.get('to')) ? q.get('to') : today;
  const from = isDate(q.get('from')) ? q.get('from') : fmt(new Date(toUTC(to).getTime() - 29 * DAY));
  if (from > to) return json({ error: '"From" is after "To".' }, 400);
  if (toUTC(to) - toUTC(from) > 5 * 366 * DAY) return json({ error: 'Pick a range of 5 years or less.' }, 400);
  const group = ['day', 'week', 'month', 'year'].includes(q.get('group')) ? q.get('group') : 'day';

  // Strong consistency: a click shows on the dashboard straight away (the default can lag up to 60s).
  const store = getStore({ name: STORE, consistency: 'strong' });
  const lists = await Promise.all(monthsBetween(from, to).map((m) => store.list({ prefix: `${m}/` })));
  const clicks = lists.flatMap((l) => l.blobs.map((b) => parseKey(b.key)).filter(Boolean));

  return json(report(clicks, { from, to, group, link: q.get('link') || '', page: q.get('page') || '' }));
};
