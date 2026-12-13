import type { Metadata } from 'next';
import { socialMeta } from '@/lib/social-meta';
import Script from 'next/script';

export const metadata: Metadata = {
  title: 'Blog',
  description:
    'Articles from Heirloom Cribs & More on solid hardwood cribs, convertible nursery furniture, finishes and caring for the pieces you buy.',
  alternates: { canonical: '/blog' },
  ...socialMeta({ path: '/blog' }),
};

/*
 * Soro's embedded blog.
 *
 * The widget renders everything client-side into #soro-blog: the article list,
 * and a single article when the address carries ?post=<slug>. It reads those
 * parameters from window.location itself and switches with pushState, so this
 * page never touches searchParams and stays statically prerendered. When it
 * opens an article it rewrites the page's canonical, title and description in
 * place, so the canonical above is the list's.
 *
 * This is separate from the /api/soro -> /guides pipeline (docs/SORO-GUIDES.md),
 * which stores articles server-side and runs the banned-wording check on them.
 * Nothing here checks copy: what Soro publishes to the embed is what shows.
 *
 * The script's origin is in the CSP's script-src and connect-src in
 * next.config.ts (it fetches articles and posts a page "sighting" back).
 *
 * The footer links here with a plain <a>, not <Link>: next/script runs a given
 * src once per page load, so a client-side return to /blog would find an empty
 * container. A full load lets the widget start fresh.
 */
const SORO_EMBED_SRC =
  'https://app.trysoro.com/api/embed/115fe736-d6bb-4beb-9543-e2febc6f0ee5';

export default function BlogPage() {
  return (
    <div className="container blog-page">
      <p className="label-caps text-on-surface-variant">Journal</p>
      <h1 className="headline-xl">Blog</h1>
      <div id="soro-blog" className="blog-embed" />
      <Script src={SORO_EMBED_SRC} strategy="afterInteractive" />
    </div>
  );
}
