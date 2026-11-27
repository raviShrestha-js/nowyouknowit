// Checks the built site (dist/) against the copy rules and for unfinished links.
// Run after `npm run build`:  npm run check:copy
//   --allow-placeholders  don't fail on WHOP_* placeholder links (useful before links are pasted)
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve('dist');
const allowPlaceholders = process.argv.includes('--allow-placeholders');

// Phrases that contain a banned word but are allowed, because they say the opposite or are required wording.
const allowed = [
  /doesn['’]t guarantee a test result/gi, // required disclaimer
  /does not guarantee that a learner will pass/gi, // Terms of Service
  /guarantees that cannot be excluded under the Australian Consumer Law/gi, // ACL wording in legal pages
  /not official government (publications|advice)/gi, // legal pages
  /official (advice|road rules|source)/gi, // Terms of Service, section 3
  /No one can promise that/gi,
];
const rules = [
  { name: '"official"', re: /\bofficial\b/gi },
  { name: '"guarantee"', re: /\bguarantee(d|s)?\b/gi },
  { name: '"at home"', re: /\bat home\b/gi },
  { name: '"instant fail"', re: /\binstant(ly)? fail/gi },
  { name: 'pink', re: /\bpink\b|#ff(c0cb|69b4|1493)/gi },
];

const files = [];
const walk = (d) => {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.html')) files.push(p);
  }
};
if (!fs.existsSync(dist)) {
  console.error('No dist/ folder. Run `npm run build` first.');
  process.exit(1);
}
walk(dist);

let problems = 0;
const placeholders = new Map();
const pages = new Set(files.map((f) => '/' + path.relative(dist, f).replace(/\\/g, '/').replace(/(index)?\.html$/, '').replace(/\/$/, '')));
pages.add('/');
const brokenLinks = [];

for (const file of files) {
  const rel = path.relative(dist, file);
  const html = fs.readFileSync(file, 'utf8');
  // Visible text only (drop scripts/styles/tags), then remove allowed phrases.
  let text = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, ' ');
  for (const a of allowed) text = text.replace(a, ' ');
  for (const r of rules) {
    for (const m of text.matchAll(r.re)) {
      const i = m.index ?? 0;
      console.log(`✗ ${rel}: ${r.name} in "…${text.slice(Math.max(0, i - 50), i + 50).trim()}…"`);
      problems++;
    }
  }
  // Placeholder Whop links and internal links that go nowhere.
  for (const m of html.matchAll(/href="([^"]+)"/g)) {
    const href = m[1];
    if (/^WHOP_/.test(href)) {
      if (!placeholders.has(href)) placeholders.set(href, new Set());
      placeholders.get(href).add(rel);
    } else if (href.startsWith('/') && !href.startsWith('//') && !href.startsWith('/_astro/')) {
      const p = href.split('#')[0].split('?')[0].replace(/\/$/, '') || '/';
      const isFile = fs.existsSync(path.join(dist, p)) && fs.statSync(path.join(dist, p)).isFile();
      if (!pages.has(p) && !isFile) brokenLinks.push(`${rel} → ${href}`);
    }
  }
}

if (brokenLinks.length) {
  console.log('\n✗ Internal links that go nowhere:');
  [...new Set(brokenLinks)].forEach((l) => console.log('  ' + l));
  problems += brokenLinks.length;
}

if (placeholders.size) {
  console.log(`\n${allowPlaceholders ? '!' : '✗'} Whop links still to paste into src/data/products.json:`);
  for (const [k, v] of placeholders) console.log(`  ${k}  (used on ${v.size} page${v.size > 1 ? 's' : ''})`);
  if (!allowPlaceholders) problems += placeholders.size;
}

console.log(`\nChecked ${files.length} pages.`);
if (problems) {
  console.log(`${problems} problem(s) found.`);
  process.exit(1);
}
console.log('✓ Copy rules followed and no dead internal links.');
