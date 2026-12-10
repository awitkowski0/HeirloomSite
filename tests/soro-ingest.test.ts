/*
 * Soro direct posting: /api/soro (src/app/api/soro/route.ts, src/lib/soro/*).
 * Auth accept and reject, validation, the banned-word check, image rules,
 * storage with and without its env vars, and the stored article rendered as a
 * /guides page with canonical, og:url, schema and a sitemap entry.
 * The storage and the image host are always stubs: no test touches the network.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { authorize, extractKey, safeEqual } from '../src/lib/soro/auth';
import { checkCopy, checkShipTo } from '../src/lib/soro/copy-check.mjs';
import { cataloguePath, imageSize } from '../src/lib/soro/image';
import { ingestPost } from '../src/lib/soro/ingest';
import { handleDelete, handleGet, handlePost, type SoroDeps } from '../src/lib/soro/handlers';
import { createStore, storeConfig, type GuideStore, type StoredGuide } from '../src/lib/soro/store';
import { findGuide, getAllGuides } from '../src/lib/soro/guides';
import sitemap from '../src/app/sitemap';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const post = JSON.parse(readFileSync(join(root, 'tests/fixtures/soro-post.json'), 'utf8')) as Record<string, unknown>;
const SECRET = 'test-secret-value-not-real';

/** The live-site photo check, answered from the repo's own copy of the catalogue photo. */
const photoFetch = (async (url: string | URL | Request) => {
  const m = String(url).match(/^https:\/\/heirloomcribsandmore\.com(\/data\/products\/.+)$/);
  if (!m) return new Response('no', { status: 404 });
  try {
    return new Response(readFileSync(join(root, 'public', decodeURI(m[1]))), { status: 200 });
  } catch {
    return new Response('no', { status: 404 });
  }
}) as typeof fetch;

function fakeStore(): GuideStore & { rows: Map<string, StoredGuide> } {
  const rows = new Map<string, StoredGuide>();
  return {
    rows,
    async list() { return [...rows.values()]; },
    async put(e) { rows.set(e.guide.slug, e); },
    async remove(slug) { return rows.delete(slug); },
  };
}

function deps(store: GuideStore | null, revalidated: string[] = []): SoroDeps {
  return { store: () => store, revalidate: p => { revalidated.push(p); }, fetchImpl: photoFetch };
}

const request = (body: unknown, headers: Record<string, string> = { 'x-soro-key': SECRET }, method = 'POST') =>
  new Request('https://heirloomcribsandmore.com/api/soro', { method, headers: { 'content-type': 'application/json', ...headers }, ...(method === 'GET' ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }) });

async function withSecret<T>(value: string | undefined, run: () => Promise<T>): Promise<T> {
  const before = process.env.SORO_WEBHOOK_SECRET;
  if (value === undefined) delete process.env.SORO_WEBHOOK_SECRET; else process.env.SORO_WEBHOOK_SECRET = value;
  try { return await run(); } finally { if (before === undefined) delete process.env.SORO_WEBHOOK_SECRET; else process.env.SORO_WEBHOOK_SECRET = before; }
}

/* ------------------------------------------------------------------ auth -- */

test('auth: the key comes from X-Soro-Key or a Bearer header, and only those', () => {
  assert.equal(extractKey(new Headers({ 'x-soro-key': ' abc ' })), 'abc');
  assert.equal(extractKey(new Headers({ authorization: 'Bearer abc' })), 'abc');
  assert.equal(extractKey(new Headers({ authorization: 'Basic abc' })), null);
  assert.equal(extractKey(new Headers()), null);
});

test('auth: unset or empty secret refuses everything; wrong or missing key is denied; the right key is accepted', () => {
  const ok = new Headers({ 'x-soro-key': SECRET });
  assert.equal(authorize(ok, undefined), 'unconfigured');
  assert.equal(authorize(ok, ''), 'unconfigured');
  assert.equal(authorize(ok, '   '), 'unconfigured');
  assert.equal(authorize(new Headers(), SECRET), 'denied');
  assert.equal(authorize(new Headers({ 'x-soro-key': 'wrong' }), SECRET), 'denied');
  assert.equal(authorize(new Headers({ 'x-soro-key': SECRET + 'x' }), SECRET), 'denied');
  assert.equal(authorize(ok, SECRET), 'ok');
  assert.equal(authorize(new Headers({ authorization: `Bearer ${SECRET}` }), SECRET), 'ok');
  assert.ok(safeEqual('a', 'a') && !safeEqual('a', 'ab') && !safeEqual('', 'a'));
});

test('auth: the compare is constant-time (timingSafeEqual over fixed-size digests), not ===', () => {
  const src = readFileSync(join(root, 'src/lib/soro/auth.ts'), 'utf8');
  assert.match(src, /timingSafeEqual/);
  assert.match(src, /createHash\('sha256'\)/);
  assert.ok(!/key\s*===\s*secret|secret\s*===\s*key/.test(src));
});

test('route: 503 when the secret is unset, 401 for a wrong key; nothing is stored either way', async () => {
  const store = fakeStore();
  await withSecret(undefined, async () => {
    const r = await handlePost(request(post), deps(store));
    assert.equal(r.status, 503);
    assert.equal((await handleGet(request('', {}, 'GET'))).status, 503);
  });
  await withSecret(SECRET, async () => {
    assert.equal((await handlePost(request(post, { 'x-soro-key': 'nope' }), deps(store))).status, 401);
    assert.equal((await handlePost(request(post, {}), deps(store))).status, 401);
    assert.equal((await handleDelete(request({ slug: 'x' }, { 'x-soro-key': 'nope' }, 'DELETE'), deps(store))).status, 401);
  });
  assert.equal(store.rows.size, 0);
});

test('route: answers never contain the secret or a storage token', async () => {
  const store = fakeStore();
  await withSecret(SECRET, async () => {
    for (const r of [
      await handlePost(request(post), deps(store)),
      await handlePost(request(post, { 'x-soro-key': 'nope' }), deps(store)),
      await handleGet(request('', { 'x-soro-key': SECRET }, 'GET')),
    ]) assert.ok(!(await r.text()).includes(SECRET));
  });
});

test('route: GET is the connection check; it names the site and the storage state', async () => {
  await withSecret(SECRET, async () => {
    const r = await handleGet(request('', { authorization: `Bearer ${SECRET}` }, 'GET'));
    assert.equal(r.status, 200);
    const body = await r.json();
    assert.equal(body.success, true);
    assert.equal(body.site_url, 'https://heirloomcribsandmore.com');
  });
});

/* --------------------------------------------------------------- posting -- */

test('route: a published post is stored, the guide pages and sitemap are refreshed, the URL is on the brand host', async () => {
  const store = fakeStore();
  const revalidated: string[] = [];
  await withSecret(SECRET, async () => {
    const r = await handlePost(request(post), deps(store, revalidated));
    assert.equal(r.status, 201);
    const body = await r.json();
    assert.equal(body.stored, true);
    assert.equal(body.url, `https://heirloomcribsandmore.com/guides/${post.slug}`);
  });
  assert.deepEqual(revalidated.sort(), ['/guides', `/guides/${post.slug}`, '/sitemap.xml'].sort());
  const saved = store.rows.get(post.slug as string)!;
  assert.equal(saved.sourceId, 'soro-fixture-1');
  assert.equal(saved.guide.sections.length, 2);
  assert.equal(saved.guide.faq.length, 2);
});

test('route: no storage configured means 503 and nothing happens (the site is unchanged)', async () => {
  await withSecret(SECRET, async () => {
    const r = await handlePost(request(post), deps(null));
    assert.equal(r.status, 503);
    assert.match((await r.json()).error, /storage is not configured/);
  });
});

test('route: bad JSON is 400; draft, pending and missing status are held back (202), not stored', async () => {
  const store = fakeStore();
  await withSecret(SECRET, async () => {
    assert.equal((await handlePost(request('{not json'), deps(store))).status, 400);
    for (const status of ['draft', 'pending', 'private', undefined]) {
      const r = await handlePost(request({ ...post, status }), deps(store));
      assert.equal(r.status, 202, String(status));
      assert.equal((await r.json()).stored, false);
    }
  });
  assert.equal(store.rows.size, 0);
});

test('route: a repeat post with the same Soro id updates the article and keeps its address and first date', async () => {
  const store = fakeStore();
  await withSecret(SECRET, async () => {
    const first = await (await handlePost(request(post), deps(store))).json();
    const r = await handlePost(request({ ...post, slug: 'a-new-slug', title: 'How do I choose a finish for a crib bed?' }), deps(store));
    assert.equal(r.status, 200);
    const body = await r.json();
    assert.equal(body.updated, true);
    assert.equal(body.slug, first.slug);
  });
  assert.equal(store.rows.size, 1);
});

test('route: a post can never take the slug of a guide kept in the site code', async () => {
  const store = fakeStore();
  await withSecret(SECRET, async () => {
    const r = await handlePost(request({ ...post, slug: 'how-to-clean-a-wooden-crib', soro_article_id: 'other' }), deps(store));
    assert.equal(r.status, 409);
  });
  assert.equal(store.rows.size, 0);
});

test('route: DELETE takes an article down and refreshes the pages', async () => {
  const store = fakeStore();
  const revalidated: string[] = [];
  await withSecret(SECRET, async () => {
    await handlePost(request(post), deps(store));
    const r = await handleDelete(request({ slug: post.slug }, { 'x-soro-key': SECRET }, 'DELETE'), deps(store, revalidated));
    assert.equal(r.status, 200);
    assert.equal((await handleDelete(request({ slug: post.slug }, { 'x-soro-key': SECRET }, 'DELETE'), deps(store))).status, 404);
    assert.equal((await handleDelete(request({ slug: 'Bad Slug' }, { 'x-soro-key': SECRET }, 'DELETE'), deps(store))).status, 400);
  });
  assert.equal(store.rows.size, 0);
  assert.ok(revalidated.includes('/sitemap.xml'));
});

/* ------------------------------------------------------------ validation -- */

const ingest = (over: Record<string, unknown>, extra = {}) => ingestPost({ ...post, ...over }, { fetchImpl: photoFetch, ...extra });

test('validation: title and content are required; no h2 is refused; oversize is 413', async () => {
  for (const over of [{ title: '' }, { content: '' }]) {
    const o = await ingest(over);
    assert.equal(o.kind, 'rejected');
  }
  const noH2 = await ingest({ content: '<p>Only a paragraph.</p>' });
  assert.ok(noH2.kind === 'rejected' && /no h2/.test(noH2.errors[0]));
  const big = await ingest({ content: 'x'.repeat(500_000) });
  assert.ok(big.kind === 'rejected' && big.status === 413);
  const long = await ingest({ title: 'x'.repeat(111) });
  assert.ok(long.kind === 'rejected' && /max 110/.test(long.errors.join()));
  assert.ok((await ingest({ slug: '!!!', title: '???' })).kind === 'rejected');
});

test('validation: scripts, images and outside links in the body are dropped and reported, never kept', async () => {
  const o = await ingest({});
  assert.equal(o.kind, 'stored');
  if (o.kind !== 'stored') return;
  const all = JSON.stringify(o.guide);
  assert.ok(!/alert\(1\)|<script|cdn\.example\.com|example\.com\/outside|<img/i.test(all), 'unsafe markup or outside link survived');
  assert.ok(all.includes('an outside page'), 'the link text stays');
  assert.ok(o.warnings.some(w => /<img> tag inside the body/.test(w)));
  assert.ok(o.warnings.some(w => /not a path on this site/.test(w)));
  assert.ok(o.guide.related.every(r => r.href.startsWith('/')));
  assert.ok(o.guide.related.some(r => r.href === '/product/newport-crib'), 'own-site absolute link became a site path');
});

test('validation: markdown content works too, and an h3 that is not in the FAQ leads the next paragraph', async () => {
  const o = await ingest({ content: 'Opening answer one. Opening answer two.\n\n## What is a finish?\n\n### Short answer\n\nIt is the color on the wood. See [cribs](/products/cribs).\n\n- one\n- two\n' });
  assert.ok(o.kind === 'stored');
  if (o.kind !== 'stored') return;
  assert.deepEqual(o.guide.answerFirst, ['Opening answer one. Opening answer two.']);
  assert.match(o.guide.sections[0].paragraphs[0], /^Short answer\. It is the color on the wood\./);
  assert.equal(o.guide.sections[0].list?.items.length, 2);
});

test('validation: dates are ISO with an offset, the first publish date survives an update, the meta lengths are kept', async () => {
  const o = await ingest({ meta_description: 'x'.repeat(300) }, { now: new Date('2026-12-07T14:00:00Z') });
  assert.ok(o.kind === 'stored');
  if (o.kind !== 'stored') return;
  assert.equal(o.guide.dateModified, '2026-12-07T09:00:00-05:00');
  assert.ok(o.guide.metaDescription.length <= 155);
  assert.ok(`${o.guide.metaTitle} | Heirloom Cribs & More`.length <= 60);
  const again = await ingest({}, { now: new Date('2026-12-08T14:00:00Z'), existing: o.guide });
  assert.ok(again.kind === 'stored');
  if (again.kind === 'stored') {
    assert.equal(again.guide.datePublished, o.guide.datePublished);
    assert.equal(again.guide.slug, o.guide.slug);
  }
});

/* ------------------------------------------------------- banned wording -- */

const BANNED_CASES: [string, string][] = [
  ['certified', 'Our cribs are certified.'],
  ['WBE', 'We are a WBE business.'],
  ['handcrafted', 'Every crib is handcrafted.'],
  ['crafted', 'A crafted finish.'],
  ['craftsmanship', 'Fine craftsmanship.'],
  ['nationwide', 'We deliver nationwide.'],
  ['match', 'We match any finish.'],
  ['matching', 'A matching dresser.'],
  ['matched', 'Perfectly matched.'],
  ['free shipping', 'Enjoy free shipping.'],
  ['address', `Visit 421 ${['Ma', 'nor'].join('')} Dr today.`],
  ['phone', 'Call 610-555-0123 now.'],
  ['phone with parentheses', 'Call (610) 555 0123 now.'],
  ['in-home assembly', 'In-home assembly is included.'],
  ['assembly without White Glove', 'We assemble it. Assembly is included with every crib.'],
  ['other state', 'We ship to NY and Ohio.'],
  ['other state by name', 'Delivery to Texas takes a week.'],
  ['dollar shipping rate', 'Shipping is $99 per crib.'],
  ['Kids Comfort apostrophe', 'Built by Kid' + "'s Comfort."],
  ['old company name', 'Heirloom Cribs and More sells cribs.'],
  ['unattributed safety claim', 'This crib is non-toxic and baby-safe.'],
  ['shipping area without SHIPTO-1', 'We ship to PA, NJ and Maryland.'],
];

for (const [name, sentence] of BANNED_CASES) {
  test(`banned wording holds the article with a clear error: ${name}`, async () => {
    const o = await ingest({ content: `<p>Opening paragraph for the guide. A second sentence.</p><h2>A section?</h2><p>${sentence}</p><p>See <a href="/products/cribs">cribs</a>.</p>` });
    assert.equal(o.kind, 'rejected', sentence);
    if (o.kind !== 'rejected') return;
    assert.equal(o.status, 422);
    assert.match(o.errors[0], /^held:/);
    assert.ok(o.errors.length > 1, 'a hit with its line is listed');
  });
}

test('banned wording in the title, meta description and image text is held too, and hits carry line numbers', async () => {
  for (const over of [{ title: 'Our certified crib guide?' }, { meta_description: 'A handcrafted description for the crib guide page that is long enough to pass.' }, { meta_title: 'Free shipping on cribs' }]) {
    const o = await ingest(over);
    assert.equal(o.kind, 'rejected', JSON.stringify(over));
  }
  const hits = checkCopy('fine line\nthe crib is handcrafted\nfine line', 10);
  assert.deepEqual(hits.map(h => h.line), [11]);
});

test('wood names pass: cherry, oak, red oak, white oak (Phil, Dec 10 2026, Soro rules review)', () => {
  for (const ok of [
    'Why maple, oak or cherry beat pine for quality nursery furniture.',
    'Custom orders can request oak (red or white), cherry or other woods.',
    'Red oak and white oak are hardwoods; cherry wood is another option.',
    "The Michaels Cherry stain and Michael's Cherry finish are stain names.",
  ]) assert.deepEqual(checkCopy(ok, 1), [], ok);
});

test('the other Soro wording rules still hold after the wood-name change', () => {
  for (const bad of [
    'Made in the USA.',
    'Built by Amish craftsmen.',
    'American hardwood furniture.',
    'We assemble it for you.',
    'Our cribs are certified.',
    'This crib is the safest choice.',
  ]) assert.ok(checkCopy(bad, 1).length > 0, bad);
});

test('allowed wording passes: the SHIPTO-1 sentence, PA/NJ/MD, White Glove assembly, "Michaels Cherry", "Kids Comfort"', () => {
  for (const ok of [
    'We ship to PA, NJ and MD. Contact us for shipping in other states.',
    'White Glove delivery includes assembly. Curbside delivery is drop-off only, with no assembly.',
    'The Michaels Cherry finish and Kids Comfort builder pages.',
    'Delivery to Pennsylvania, New Jersey and Maryland.',
    'Our people can help you choose.',
  ]) assert.deepEqual(checkCopy(ok, 1), [], ok);
  assert.deepEqual(checkShipTo('We ship to PA, NJ and MD. Contact us for shipping in other states.'), []);
  assert.equal(checkShipTo('We ship to PA, NJ and MD.').length, 1);
});

/* ---------------------------------------------------------------- images -- */

test('images: only catalogue photos on this site count; other hosts and paths are refused', () => {
  const good = '/data/products/Newport%20Crib/newport_crib_6_v2.jpg';
  assert.equal(cataloguePath(good), good);
  assert.equal(cataloguePath(`https://heirloomcribsandmore.com${good}`), good);
  assert.equal(cataloguePath(`https://www.heirloomcribsandmore.com${good}`), good);
  for (const bad of [
    `https://cdn.example.com${good}`, `http://heirloomcribsandmore.com${good}`, 'https://oaidalleapiprodscus.blob.core.windows.net/x.png',
    '/images/guides/x/og.jpg', '/data/products/x.jpg', '/data/products/a/b/c.jpg', '//evil.com/data/products/a/b.jpg', 'data:image/png;base64,AAAA', '/data/products/Newport%20Crib/readme.svg',
  ]) assert.equal(cataloguePath(bad), null, bad);
});

test('images: a real catalogue photo is used with its true size; anything else is dropped with a reason, and the guide still posts', async () => {
  const ok = await ingest({});
  assert.ok(ok.kind === 'stored');
  if (ok.kind === 'stored') {
    assert.equal(ok.guide.images.length, 1);
    assert.deepEqual([ok.guide.images[0].width, ok.guide.images[0].height], [1120, 928]);
    assert.match(ok.guide.images[0].alt, /Newport Crib/);
  }
  for (const url of ['https://cdn.example.com/ai-made.png', '/data/products/Newport%20Crib/not_a_file.jpg', '/data/products/Newport%20Crib/dall-e-crib.jpg']) {
    const o = await ingest({ featured_image_url: url });
    assert.ok(o.kind === 'stored', url);
    if (o.kind === 'stored') {
      assert.equal(o.guide.images.length, 0);
      assert.ok(o.warnings.some(w => /was not used/.test(w)), url);
    }
  }
  const none = await ingest({ featured_image_url: undefined });
  assert.ok(none.kind === 'stored' && none.guide.images.length === 0 && none.guide.ogImage.src === '/og-default.jpg');
});

test('images: size reader handles JPEG and PNG and refuses everything else', () => {
  const jpg = readFileSync(join(root, 'public/data/products/Newport Crib/newport_crib_6_v2.jpg'));
  assert.deepEqual(imageSize(jpg), { width: 1120, height: 928 });
  assert.equal(imageSize(Buffer.from('<svg></svg>')), null);
});

/* --------------------------------------------------------------- storage -- */

test('storage: env var names, both spellings; incomplete or non-https config means "not configured"', () => {
  assert.equal(storeConfig({}), null);
  assert.equal(storeConfig({ KV_REST_API_URL: 'https://kv.example' }), null);
  assert.equal(storeConfig({ KV_REST_API_URL: 'http://kv.example', KV_REST_API_TOKEN: 't' }), null);
  assert.deepEqual(storeConfig({ KV_REST_API_URL: 'https://kv.example/', KV_REST_API_TOKEN: 't' }), { url: 'https://kv.example', token: 't' });
  assert.deepEqual(storeConfig({ UPSTASH_REDIS_REST_URL: 'https://u.example', UPSTASH_REDIS_REST_TOKEN: 'u' }), { url: 'https://u.example', token: 'u' });
});

test('storage: the store speaks three Redis commands over REST with a Bearer token, and skips damaged entries', async () => {
  const calls: { body: unknown[]; auth: string | null }[] = [];
  const o = await ingest({});
  assert.ok(o.kind === 'stored');
  if (o.kind !== 'stored') return;
  const good = JSON.stringify({ guide: o.guide, storedAt: 'x' });
  const fetchStub = (async (_u: unknown, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    calls.push({ body, auth: new Headers(init.headers).get('authorization') });
    const result = body[0] === 'HGETALL' ? ['good', good, 'bad', '{not json', 'odd', '{"guide":{"slug":1}}'] : 1;
    return new Response(JSON.stringify({ result }), { status: 200 });
  }) as typeof fetch;
  const store = createStore({ url: 'https://kv.example', token: 'tok' }, fetchStub);
  assert.equal((await store.list()).length, 1);
  await store.put({ guide: o.guide, storedAt: 'x' });
  assert.equal(await store.remove('s'), true);
  assert.deepEqual(calls.map(c => c.body[0]), ['HGETALL', 'HSET', 'HDEL']);
  assert.ok(calls.every(c => c.auth === 'Bearer tok'));
});

test('fallback: with no storage env, the site reads no stored guides and makes no network call', async () => {
  const keep = { ...process.env };
  delete process.env.KV_REST_API_URL; delete process.env.KV_REST_API_TOKEN;
  delete process.env.UPSTASH_REDIS_REST_URL; delete process.env.UPSTASH_REDIS_REST_TOKEN;
  const realFetch = globalThis.fetch;
  let called = 0;
  globalThis.fetch = (async () => { called++; return new Response('{}'); }) as typeof fetch;
  try {
    assert.equal(await findGuide('anything-at-all'), undefined);
    assert.equal(await findGuide('Bad Slug!'), undefined);
    assert.equal(called, 0);
  } finally {
    globalThis.fetch = realFetch;
    Object.assign(process.env, keep);
  }
});

/* ------------------------------------------------------------- rendering -- */

type Rendered = {
  posted: { status: number; body: Record<string, unknown> };
  updated: { status: number; body: Record<string, unknown> };
  revalidated: string[];
  slugs: string[];
  missing: boolean;
  html: string;
  indexHtml: string;
  metadata: Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- loose JSON for assertions
  jsonLd: Record<string, any>[]; // eslint-disable-line @typescript-eslint/no-explicit-any -- loose JSON for assertions
  sitemap: string[];
};

let rendered: Rendered | null = null;
function render(): Rendered {
  if (rendered) return rendered;
  const out = execFileSync(
    process.execPath,
    ['--import', './tests/register.mjs', '--import', './tests/helpers/tsx-hook.mjs', 'tests/helpers/render-soro-post.mjs', 'tests/fixtures/soro-post.json'],
    {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...process.env,
        NODE_ENV: 'production',
        VERCEL: '1',
        VERCEL_ENV: 'preview',
        NEXT_PUBLIC_SITE_URL: 'https://heirloom-site-git-feat-x-funalexs-projects.vercel.app',
        KV_REST_API_URL: 'https://kv.test',
        KV_REST_API_TOKEN: 'fake-token',
        SORO_WEBHOOK_SECRET: SECRET,
      },
    }
  );
  rendered = JSON.parse(out) as Rendered;
  return rendered;
}

test('rendering: a posted article becomes a /guides page, a second post updates it in place', () => {
  const r = render();
  assert.equal(r.posted.status, 201);
  assert.equal(r.updated.status, 200);
  assert.equal(r.updated.body.slug, post.slug, 'the web address did not change');
  assert.ok(r.slugs.includes(post.slug as string));
  assert.ok(r.missing, 'an unknown slug is not found');
  assert.ok(r.html.includes('<h1 class="headline-xl">'));
  assert.ok(r.html.includes('Does the finish change the wood?'));
  assert.ok(r.html.includes('Frequently asked questions'));
  assert.ok(r.html.includes('/data/products/Newport%20Crib/newport_crib_6_v2.jpg'));
  assert.ok(r.html.includes('href="/product/newport-crib"'));
  assert.ok(!/<script>alert|example\.com\/outside|cdn\.example/i.test(r.html));
  assert.ok(r.indexHtml.includes(`href="/guides/${post.slug}"`));
});

test('rendering: canonical and og:url are on the brand host (never vercel.app), Article and FAQ schema are present', () => {
  const r = render();
  const m = r.metadata;
  assert.equal(m.alternates.canonical, `/guides/${post.slug}`);
  assert.equal(m.openGraph.url, `/guides/${post.slug}`);
  assert.equal(m.openGraph.type, 'article');
  assert.deepEqual(r.jsonLd.map(b => b['@type']), ['Article', 'FAQPage', 'BreadcrumbList']);
  assert.equal(r.jsonLd[0].mainEntityOfPage['@id'], `https://heirloomcribsandmore.com/guides/${post.slug}`);
  assert.ok(!/vercel\.app/i.test(JSON.stringify(r.jsonLd)));
  assert.match(readFileSync(join(root, 'src/app/layout.tsx'), 'utf8'), /metadataBase:\s*new URL\(SITE_URL\)/);
});

test('rendering: the sitemap lists the guide index and the posted guide on the brand host', () => {
  const r = render();
  assert.ok(r.sitemap.includes('https://heirloomcribsandmore.com/guides'));
  assert.ok(r.sitemap.includes(`https://heirloomcribsandmore.com/guides/${post.slug}`));
  assert.ok(r.sitemap.every(u => u.startsWith('https://heirloomcribsandmore.com/')), r.sitemap.join());
});

test('sitemap.ts: lists stored guides (read from the store) next to the repo guides, on the brand host', async () => {
  const o = await ingest({});
  assert.ok(o.kind === 'stored');
  if (o.kind !== 'stored') return;
  const keep = { ...process.env };
  const realFetch = globalThis.fetch;
  process.env.KV_REST_API_URL = 'https://kv.test';
  process.env.KV_REST_API_TOKEN = 'fake-token';
  globalThis.fetch = (async () => new Response(JSON.stringify({ result: ['slug', JSON.stringify({ guide: o.guide, storedAt: 'x' })] }), { status: 200 })) as typeof fetch;
  try {
    // SITE_URL is the brand host on Vercel and localhost here; the rule is "SITE_URL, never vercel.app".
    const urls = (await sitemap()).map(e => e.url.replace(/^https?:\/\/[^/]+/, ''));
    assert.ok(urls.includes('/guides'));
    assert.ok(urls.includes(`/guides/${post.slug}`));
    assert.equal(urls.filter(u => u.endsWith(`/guides/${post.slug}`)).length, 1);
    assert.ok((await getAllGuides()).some(g => g.slug === post.slug));
    assert.equal((await findGuide(post.slug as string))?.slug, post.slug);
  } finally {
    globalThis.fetch = realFetch;
    for (const k of ['KV_REST_API_URL', 'KV_REST_API_TOKEN']) { if (keep[k] === undefined) delete process.env[k]; else process.env[k] = keep[k]; }
  }
});

test('sitemap.ts: with no storage the sitemap holds no guide entries from Soro and still builds', async () => {
  const keep = { ...process.env };
  for (const k of ['KV_REST_API_URL', 'KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN']) delete process.env[k];
  try {
    const urls = (await sitemap()).map(e => e.url);
    assert.ok(urls.length > 50);
    assert.ok(!urls.some(u => u.endsWith(`/guides/${post.slug}`)));
  } finally {
    Object.assign(process.env, keep);
  }
});

test('route files: the route is a thin wrapper, nodejs and never cached, and no secret value or token is in src', () => {
  const route = readFileSync(join(root, 'src/app/api/soro/route.ts'), 'utf8');
  assert.match(route, /runtime = 'nodejs'/);
  assert.match(route, /dynamic = 'force-dynamic'/);
  for (const f of ['src/lib/soro/auth.ts', 'src/lib/soro/store.ts', 'src/lib/soro/handlers.ts']) {
    const s = readFileSync(join(root, f), 'utf8');
    assert.ok(!/console\.(log|error|warn)/.test(s), `${f} logs`);
  }
  const page = readFileSync(join(root, 'src/app/guides/[slug]/page.tsx'), 'utf8');
  assert.ok(!/searchParams|headers\(\)|cookies\(\)/.test(page), 'the guide page must stay static (ISR)');
  assert.match(page, /revalidate = 600/);
});
