import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CONVERSION_FAQ,
  CONVERSION_HOWTO,
  FINISHES_FAQ,
  GUIDE_MONEY_LEADS,
  GUIDE_MONEY_LINKS,
} from '../src/lib/guide-schema';

/*
 * Pricing App #394 (brief #387 section 4): the four guides link in-body to the
 * three money pages, and HowTo / FAQPage markup exists only where the page
 * renders the matching steps or questions, with text equal to the visible copy.
 * The pages are rendered to static HTML in a child process with a vercel.app
 * NEXT_PUBLIC_SITE_URL, so the brand host is checked too.
 */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
type Pages = Record<'care' | 'finishes' | 'safety' | 'conversion', string>;

let rendered: Pages | null = null;
function pages(): Pages {
  if (rendered) return rendered;
  const out = execFileSync(
    process.execPath,
    ['--import', './tests/register.mjs', '--import', './tests/helpers/tsx-hook.mjs', 'tests/helpers/render-394-guides.mjs'],
    {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...process.env,
        NODE_ENV: 'production',
        VERCEL: '1',
        VERCEL_ENV: 'preview',
        NEXT_PUBLIC_SITE_URL: 'https://heirloom-site-git-feat-x-funalexs-projects.vercel.app',
      },
    }
  );
  rendered = JSON.parse(out) as Pages;
  return rendered;
}

const decode = (s: string) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

/** Visible text: scripts dropped, tags dropped, entities decoded, whitespace collapsed. */
function visible(html: string): string {
  return decode(
    html
      .replace(/<script[\s\S]*?<\/script>/g, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

// Parsed JSON-LD is probed structurally by the assertions below.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LdNode = Record<string, any>;

function jsonLd(html: string): LdNode[] {
  const out: LdNode[] = [];
  const re = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const node = JSON.parse(m[1].replace(/\\u003c/g, '<').replace(/\\u003e/g, '>').replace(/\\u0026/g, '&'));
    // BreadcrumbList (Pricing App #55 a12) is navigation markup on every info
    // page; these assertions are about the FAQ / HowTo nodes only.
    if (node['@type'] === 'BreadcrumbList') continue;
    out.push(node);
  }
  return out;
}

const ALL = ['care', 'finishes', 'safety', 'conversion'] as const;

test('each guide links in the body to the three money pages', () => {
  const p = pages();
  assert.deepEqual(
    GUIDE_MONEY_LINKS.map(l => l.href),
    ['/product/french-country-crib-slat-style-front', '/collections/french-country', '/product/hudson']
  );
  for (const key of ALL) {
    const body = p[key].slice(p[key].indexOf('class="container doc-page"'));
    for (const l of GUIDE_MONEY_LINKS) {
      assert.match(body, new RegExp(`<a [^>]*href="${l.href}"[^>]*>${l.label.replace(/[()]/g, '\\$&')}</a>`), `${key} missing in-body link to ${l.href}`);
    }
  }
});

test('Brand #394 comment 7450007905: all four guides use the /safety lead, verbatim', () => {
  const p = pages();
  const lead = 'See these pieces:';
  assert.equal(GUIDE_MONEY_LEADS.care, lead);
  assert.equal(GUIDE_MONEY_LEADS.finishes, lead);
  assert.equal(GUIDE_MONEY_LEADS.safety, lead);
  assert.equal(GUIDE_MONEY_LEADS.conversion, lead);
  for (const key of ALL) {
    assert.ok(visible(p[key]).includes(lead), `${key} missing lead`);
    assert.ok(!visible(p[key]).includes('See the finishes on these pages:'));
    assert.ok(!visible(p[key]).includes('See the finish choices on these pages:'));
    assert.ok(!visible(p[key]).includes('See the conversion kits listed on these pages:'));
  }
});

test('/how-conversion-works: HowTo mirrors the three visible steps; FAQPage only the rendered questions', () => {
  const html = pages().conversion;
  const text = visible(html);
  const ld = jsonLd(html);
  const howTo = ld.find(n => n['@type'] === 'HowTo');
  const faq = ld.find(n => n['@type'] === 'FAQPage');
  assert.ok(howTo && faq);
  assert.equal(ld.length, 2);
  assert.equal(howTo.name, CONVERSION_HOWTO.name);
  assert.ok(text.includes(howTo.name));
  assert.ok(text.includes(howTo.description));
  assert.equal(howTo.step.length, 3);
  howTo.step.forEach((s: LdNode, i: number) => {
    assert.equal(s['@type'], 'HowToStep');
    assert.equal(s.position, i + 1);
    assert.ok(text.includes(s.name), `step name not visible: ${s.name}`);
    assert.ok(text.includes(s.text), `step text not visible verbatim: ${s.name}`);
  });
  assert.equal(howTo.url, 'https://heirloomcribsandmore.com/how-conversion-works');
  assert.equal(faq.mainEntity.length, CONVERSION_FAQ.length);
  for (const q of faq.mainEntity) {
    assert.equal(q['@type'], 'Question');
    assert.ok(text.includes(q.name), `question not visible: ${q.name}`);
    assert.ok(text.includes(q.acceptedAnswer.text), `answer not visible: ${q.name}`);
  }
  // The visible "ask before you buy" list has no answers, so it is not in the markup.
  assert.ok(!JSON.stringify(faq).includes('guard rails'));
});

test('/finishes: FAQPage holds exactly the two rendered practical questions', () => {
  const html = pages().finishes;
  const text = visible(html);
  const ld = jsonLd(html);
  assert.equal(ld.length, 1);
  assert.equal(ld[0]['@type'], 'FAQPage');
  assert.equal(ld[0].mainEntity.length, FINISHES_FAQ.length);
  for (const q of ld[0].mainEntity) {
    assert.ok(text.includes(q.name));
    assert.ok(text.includes(q.acceptedAnswer.text));
    assert.match(html, new RegExp(`<h3>${q.name.replace(/[?]/g, '\\?')}</h3>`));
  }
});

test('/safety and /care render no Q&A, so they carry no FAQ or HowTo markup', () => {
  const p = pages();
  assert.deepEqual(jsonLd(p.safety), []);
  assert.deepEqual(jsonLd(p.care), []);
});

test('no vercel.app, no AggregateRating, banned terms absent from rendered body text', () => {
  const p = pages();
  const banned = /handcrafted|crafted|certified|\bWBE\b|nationwide/i;
  for (const key of ALL) {
    assert.doesNotMatch(p[key], /vercel\.app/i, `${key}: vercel.app in HTML`);
    assert.doesNotMatch(p[key], /AggregateRating/, `${key}: AggregateRating`);
    assert.doesNotMatch(visible(p[key]), banned, `${key}: banned term`);
    assert.doesNotMatch(p[key], /\$\d/, `${key}: dollar amount`);
    for (const node of jsonLd(p[key])) {
      for (const url of JSON.stringify(node).match(/https?:\/\/[^"\\]+/g) ?? []) {
        assert.ok(url === 'https://schema.org' || url.startsWith('https://heirloomcribsandmore.com'), `${key}: off-brand URL ${url}`);
      }
    }
  }
});
