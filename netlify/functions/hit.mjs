// Records one link click. Called by src/components/ClickTracker.astro with navigator.sendBeacon.
//
// Privacy: stores only the date (Sydney time), the link address, the link's text and the page it was
// on. No cookies, no IP address, no browser details, nothing that identifies a person.
//
// Storage: see netlify/shared/clicks.mjs.
import { getStore } from '@netlify/blobs';
import { STORE, clickKey } from '../shared/clicks.mjs';

const ALLOWED_HOSTS = /(^|\.)nowyouknowit\.com\.au$|\.netlify\.app$|^localhost$|^127\.0\.0\.1$/;
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse/i;

const clean = (v, max) =>
  String(v ?? '')
    .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '') // no emoji in link names
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);

// x-track says what happened, so the live function can be checked with curl:
// saved | skipped: <reason> | error: <message>. ?test=1 saves a click and deletes it straight away.
const ok = (result) => new Response(null, { status: 204, headers: { 'cache-control': 'no-store', 'x-track': result } });

export default async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  // Only count clicks sent from our own pages, and skip obvious bots.
  const origin = req.headers.get('origin') || req.headers.get('referer') || '';
  let host = '';
  try {
    host = new URL(origin).hostname;
  } catch {}
  if (!ALLOWED_HOSTS.test(host)) return ok(`skipped: origin ${host || 'missing'}`);
  if (BOT.test(req.headers.get('user-agent') || '')) return ok('skipped: bot');

  const raw = await req.text();
  if (!raw || raw.length > 2000) return ok('skipped: empty or too large');
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return ok('skipped: not JSON');
  }

  const href = clean(data.href, 300);
  const page = clean(data.page, 120) || '/';
  const label = clean(data.label, 80);
  if (!href) return ok('skipped: no link');

  try {
    const store = getStore({ name: STORE, consistency: 'strong' });
    const key = clickKey({ href, label, page });
    await store.set(key, '1');
    if (new URL(req.url).searchParams.get('test') === '1') {
      await store.delete(key);
      return ok('saved (test, then deleted)');
    }
    return ok('saved');
  } catch (e) {
    console.error('track: could not save click', e.message);
    return ok(`error: ${String(e.message).slice(0, 150)}`);
  }
};
