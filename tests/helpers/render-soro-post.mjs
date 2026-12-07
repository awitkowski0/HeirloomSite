/*
 * Test-only child process for tests/soro-ingest.test.ts. Posts the fixture
 * article through the real /api/soro handler into a fake key-value store (a
 * fetch stub that speaks the three Redis commands the store uses), then reads
 * it back the way the site does: renders its /guides page, its metadata,
 * the index and the sitemap. Prints one JSON object.
 *
 * Run as: node --import ./tests/register.mjs --import ./tests/helpers/tsx-hook.mjs tests/helpers/render-soro-post.mjs <post.json>
 */
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const post = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const hash = new Map();
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const u = String(url);
  if (u.startsWith('https://kv.test')) {
    const [cmd, , field, value] = JSON.parse(init.body);
    let result = null;
    if (cmd === 'HSET') { hash.set(field, value); result = 1; }
    else if (cmd === 'HDEL') { result = hash.delete(field) ? 1 : 0; }
    else if (cmd === 'HGETALL') result = [...hash].flat();
    return new Response(JSON.stringify({ result }), { status: 200 });
  }
  // The featured image check loads the photo from the live site; serve the repo's copy instead.
  const m = u.match(/^https:\/\/heirloomcribsandmore\.com(\/data\/products\/.+)$/);
  if (m) return new Response(readFileSync(new URL(`../../public${decodeURI(m[1])}`, import.meta.url)), { status: 200 });
  return realFetch(url, init);
};

const { handlePost, liveDeps } = await import('../../src/lib/soro/handlers.ts');
const { findGuide, getAllGuides } = await import('../../src/lib/soro/guides.ts');
const { default: GuideArticle } = await import('../../src/components/guides/GuideArticle.tsx');
const { default: GuideIndex } = await import('../../src/components/guides/GuideIndex.tsx');
const guides = await import('../../src/lib/guides.ts');

const revalidated = [];
const deps = liveDeps(p => revalidated.push(p));
const req = body => new Request('https://heirloomcribsandmore.com/api/soro', {
  method: 'POST',
  headers: { 'x-soro-key': process.env.SORO_WEBHOOK_SECRET, 'content-type': 'application/json' },
  body: JSON.stringify(body),
});
const res = await handlePost(req(post), deps);
const posted = { status: res.status, body: await res.json() };
const res2 = await handlePost(req({ ...post, slug: 'renamed-by-soro', title: `${post.title} Updated` }), deps);
const updated = { status: res2.status, body: await res2.json() };

const guide = await findGuide(post.slug);
const all = await getAllGuides();
const out = {
  posted, updated, revalidated,
  slugs: all.map(g => g.slug),
  missing: (await findGuide('no-such-guide')) === undefined,
  guide,
  html: guide ? renderToStaticMarkup(h(GuideArticle, { guide })) : '',
  indexHtml: renderToStaticMarkup(h(GuideIndex, { guides: all })),
  metadata: guide ? guides.guideMetadata(guide) : null,
  jsonLd: guide ? guides.guideJsonLd(guide) : null,
  // src/app/sitemap.ts itself is checked in the parent test (it needs the react-server condition this process lacks).
  sitemap: guides.guideSitemapEntries(all).map(e => e.url),
};
process.stdout.write(JSON.stringify(out));
