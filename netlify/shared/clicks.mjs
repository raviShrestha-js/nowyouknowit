// Shared by netlify/functions/track.mjs (records clicks) and netlify/functions/clicks.mjs (dashboard data).
//
// Each click is one entry in the Netlify Blobs store "clicks", and everything about it is in the key:
//   YYYY-MM/DD/<base64url(JSON [href, label, page])>/<random>
// so reports count clicks by listing keys, never reading entries. Listing by month ("2026-12/") keeps
// a whole year's report to 12 list calls. Dates are Sydney time.

export const STORE = 'clicks';
export const TZ = 'Australia/Sydney';

const b64url = (s) => Buffer.from(s, 'utf8').toString('base64url');
const unb64url = (s) => Buffer.from(s, 'base64url').toString('utf8');

/** {year, month: 'YYYY-MM', day: 'DD', date: 'YYYY-MM-DD'} in Sydney time. */
export const sydneyDate = (d = new Date()) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-AU', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return { year: p.year, month: `${p.year}-${p.month}`, day: p.day, date: `${p.year}-${p.month}-${p.day}` };
};

export const clickKey = ({ href, label, page }, when = new Date()) => {
  const { month, day } = sydneyDate(when);
  const rand = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  return `${month}/${day}/${b64url(JSON.stringify([href, label, page]))}/${rand}`;
};

/** Key → {date: 'YYYY-MM-DD', href, label, page}, or null if it isn't a click key. */
export const parseKey = (key) => {
  const parts = key.split('/');
  if (parts.length !== 4 || !/^\d{4}-\d{2}$/.test(parts[0]) || !/^\d{2}$/.test(parts[1])) return null;
  try {
    const [href, label, page] = JSON.parse(unb64url(parts[2]));
    return { date: `${parts[0]}-${parts[1]}`, href, label, page };
  } catch {
    return null;
  }
};
