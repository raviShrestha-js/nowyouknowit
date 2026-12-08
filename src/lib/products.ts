import type { ImageMetadata } from 'astro';
import data from '../data/products.json';
import site from '../data/site.json';

export type StateCode = 'nsw' | 'vic' | 'qld' | 'wa' | 'sa' | 'tas' | 'nt' | 'act';
export type ProductType = 'kit' | 'free' | 'guide';

export interface Product {
  slug: string;
  type: ProductType;
  state: StateCode;
  name: string;
  pages: number;
  price: number | null;
  regularPrice?: number;
  priceLabel?: string;
  whopUrl: string;
  whopPlan?: string;
  whopProductId?: string;
  testName?: string;
  summary: string;
  inside: string[];
  highlights?: string[];
  audience?: string;
  fullKit?: string;
  seoTitle?: string;
  seoDescription?: string;
}

export const STATES: { code: StateCode; short: string; name: string }[] = [
  { code: 'nsw', short: 'NSW', name: 'New South Wales' },
  { code: 'vic', short: 'VIC', name: 'Victoria' },
  { code: 'qld', short: 'QLD', name: 'Queensland' },
  { code: 'wa', short: 'WA', name: 'Western Australia' },
  { code: 'sa', short: 'SA', name: 'South Australia' },
  { code: 'tas', short: 'TAS', name: 'Tasmania' },
  { code: 'nt', short: 'NT', name: 'Northern Territory' },
  { code: 'act', short: 'ACT', name: 'Australian Capital Territory' },
];

export const stateInfo = (code: string) => STATES.find((s) => s.code === code)!;

export const products: Product[] = data.products.map((p: any) => ({
  ...p,
  inside: p.inside === 'state-standard' ? data.stateStandardInside : p.inside,
}));

export const getProduct = (slug: string) => {
  const p = products.find((x) => x.slug === slug);
  if (!p) throw new Error(`Unknown product: ${slug}`);
  return p;
};

export const kits = products.filter((p) => p.type === 'kit');
export const freebies = products.filter((p) => p.type === 'free');
export const guides = products.filter((p) => p.type === 'guide');
export const kitForState = (code: string) => kits.find((k) => k.state === code);

/** A real link is an absolute https URL. Anything else (e.g. "WHOP_NSW_KIT") is a placeholder. */
export const hasLink = (p: Product) => /^https:\/\//.test(p.whopUrl);
/** Priced (or free) — what the brief calls "not TBC". */
export const hasPrice = (p: Product) => p.price !== null && p.price !== undefined;
/**
 * On sale: has a price (or is free). Price "null" = TBC = "Coming soon".
 * A priced product whose Whop link is still a placeholder is shown for sale,
 * and the build prints a warning (and `npm run check:copy` fails) until the real link is pasted.
 */
export const isAvailable = (p: Product) => hasPrice(p);

export const formatPrice = (n: number) => (n === 0 ? 'Free' : `A$${n.toFixed(2)}`);

/** Guide URL part: the slug without its state prefix, e.g. "nsw-hpt-guide" -> "hpt-guide". */
export const guidePathPart = (p: Product) => p.slug.replace(new RegExp(`^${p.state}-`), '');

export const productUrl = (p: Product) => {
  if (p.type === 'kit') return `/kits/${p.state}`;
  if (p.type === 'free') return '/free';
  return `/guides/${p.state}/${guidePathPart(p)}`;
};

/** Guides grouped by state, in the STATES order. Only states that have at least one guide. */
export const guidesForState = (code: string) => products.filter((p) => p.type === 'guide' && p.state === code);
export const guideStates = () => STATES.filter((s) => guidesForState(s.code).length > 0);

// ---- Images (optimised by astro:assets at build time) ----
const images = import.meta.glob<{ default: ImageMetadata }>('../assets/products/**/*.png', { eager: true });

const pick = (slug: string, kind: 'cover' | 'preview') =>
  Object.entries(images)
    .filter(([path]) => path.includes(`/products/${slug}/${kind}-`))
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([, m]) => m.default);

export const coverImage = (slug: string) => pick(slug, 'cover')[0];
export const previewImages = (slug: string) => pick(slug, 'preview');

// nsw-kit-product-16x9.png is NOT used: its text says "practice test at home", which breaks the copy rules.
const heroMap: Record<string, string> = {
  'vic-kit': 'vic-kit-product-16x9',
  'nsw-mini-free': 'nsw-mini-product-16x9',
  'vic-mini-free': 'vic-mini-product-16x9',
};
export const heroImage = (slug: string) => {
  const name = heroMap[slug];
  if (!name) return undefined;
  const hit = Object.entries(images).find(([path]) => path.endsWith(`/${name}.png`));
  return hit?.[1].default;
};

/** Placeholders still waiting for a real link — printed during the build. */
export const missingLinks = () => products.filter((p) => hasPrice(p) && !hasLink(p)).map((p) => `${p.slug} → ${p.whopUrl}`);

// ---- Buy buttons ----
/**
 * Attributes for any buy/claim link. It is always a real link to the Whop page, so it works
 * with no JavaScript and if Whop's script can't load. When embedding is on and the product has
 * a whopPlan, the checkout dialog (WhopCheckout.astro) opens Whop's checkout on this site instead.
 */
export const buyAttrs = (p: Product) => ({
  href: p.whopUrl,
  rel: 'noopener',
  ...(site.checkout?.embed && p.whopPlan
    ? { 'data-whop-plan': p.whopPlan, 'data-whop-product': p.slug, 'data-whop-name': p.name }
    : {}),
});
