import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sitemap from '../src/app/sitemap';
import { ORGANIZATION_SAME_AS, organizationJsonLd } from '../src/lib/seo';
import { INSTAGRAM_URL } from '../src/lib/published-contact';

/*
 * Pricing App #282 AI-search readiness (Merchant baseline, PA PR #526):
 * /llms.txt is published as a static file and the site-wide Organization
 * JSON-LD names the official Instagram and Facebook profiles in `sameAs`.
 */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LLMS = resolve(root, 'public/llms.txt');
const SHIPTO_1 = 'We ship in PA, NJ and MD. Contact us for shipping in other states.';
const BRAND = 'https://heirloomcribsandmore.com';

const BANNED: Array<[RegExp, string]> = [
  [/\bcertified\b/i, 'certified'],
  [/\bWBE\b/, 'WBE'],
  [/hand-?crafted|\bcrafted\b|craftsmanship/i, 'crafted / handcrafted / craftsmanship'],
  [/\bnationwide\b/i, 'nationwide'],
  [/\bmatch(es|ed|ing)?\b/i, 'match / matching / matched'],
  [/free\s+(shipping|delivery)/i, 'free shipping'],
    [/(?:\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/, 'phone number'],
  [/\bsafest\b|100%\s*safe|\bnon[- ]?toxic\b|\bbaby-safe\b/i, 'unattributed safety claim'],
  [/\$\s?\d/, 'dollar amount'],
  [/made in (the )?(usa|u\.s\.|united states|america)|\bamish\b|american hardwood/i, 'held origin line'],
  [/(kid['\u2019]s|kids['\u2019])\s+comfort/i, 'Kids Comfort with apostrophe'],
  [/vercel\.app/i, 'vercel.app host'],
  [/Heirloom\s+Cribs\s+and\s+More/i, 'old company name'],
];

test('#282: /llms.txt exists, follows the llms.txt shape and carries the exact SHIPTO-1 line', () => {
  assert.ok(existsSync(LLMS), 'public/llms.txt missing');
  const text = readFileSync(LLMS, 'utf8');
  assert.match(text, /^# Heirloom Cribs & More\n/);
  assert.match(text, /\n> /);
  assert.ok(text.includes(SHIPTO_1), 'exact SHIPTO-1 line missing');
  for (const h of ['## Key Collections', '## Guides & Resources', '## Store Info & Policies']) {
    assert.ok(text.includes(h), `missing section ${h}`);
  }
  assert.ok(text.endsWith('\n'), 'file should end with a newline');
});

test('#282: /llms.txt has 0 banned words and no vercel.app host', () => {
  const text = readFileSync(LLMS, 'utf8');
  for (const [re, label] of BANNED) assert.doesNotMatch(text, re, `banned: ${label}`);
});

test('#282: every URL in /llms.txt is a brand-host URL listed in the sitemap (or sitemap.xml)', async () => {
  const text = readFileSync(LLMS, 'utf8');
  const urls = text.match(/https?:\/\/[^\s)>"]+/g) ?? [];
  assert.ok(urls.length >= 10, 'expected linked pages');
  // The sitemap origin depends on the environment (localhost in tests), so
  // compare paths and require every llms.txt URL to use the brand host.
  const listed = new Set((await sitemap()).map(e => new URL(e.url).pathname));
  listed.add('/sitemap.xml');
  for (const u of urls) {
    assert.ok(u.startsWith(`${BRAND}/`), `${u} is not on ${BRAND}`);
    assert.ok(listed.has(new URL(u).pathname), `${u} is not in the sitemap`);
  }
});

test('#282: Organization JSON-LD sameAs lists the official Instagram and Facebook profiles', () => {
  const ld = organizationJsonLd();
  assert.deepEqual(ld.sameAs, [
    'https://www.instagram.com/heirloomcribs/',
    'https://www.facebook.com/heirloomcribsandmore/',
  ]);
  assert.equal(ORGANIZATION_SAME_AS[0], INSTAGRAM_URL, 'sameAs Instagram must equal the footer Instagram');
  assert.equal(ld['@type'], 'Organization');
  const layout = readFileSync(resolve(root, 'src/app/layout.tsx'), 'utf8');
  assert.ok(layout.includes('organizationJsonLd()'), 'layout must inject Organization JSON-LD');
});
