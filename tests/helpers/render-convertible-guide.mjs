/*
 * Test-only child process: renders the convertible-crib guide page to HTML
 * under a preview env whose NEXT_PUBLIC_SITE_URL is a vercel.app host, so
 * tests can prove canonical/schema stay on the brand host.
 */
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const { default: Page } = await import('../../src/app/guides/are-convertible-cribs-worth-it/page.tsx');
const seo = await import('../../src/lib/seo.ts');

const out = {
  siteUrl: seo.SITE_URL,
  html: renderToStaticMarkup(h(Page)),
};
process.stdout.write(JSON.stringify(out));
