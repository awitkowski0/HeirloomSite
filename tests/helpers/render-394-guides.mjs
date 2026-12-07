/*
 * Test-only child process for tests/issue-394-guide-schema.test.ts. Renders the
 * four guide pages to static HTML and prints them as one JSON object.
 * Run as: node --import ./tests/register.mjs --import ./tests/helpers/tsx-hook.mjs tests/helpers/render-394-guides.mjs
 */
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { registerHooks } from 'node:module';

// next/image needs the Next runtime; static HTML only needs a plain <img>
// (the pages under test use it through BrandSketch).
const imageShim = new URL('./next-image-shim.mjs', import.meta.url).href;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'next/image') return { url: imageShim, shortCircuit: true };
    return nextResolve(specifier, context);
  },
});

const pages = {
  care: '../../src/app/care/page.tsx',
  finishes: '../../src/app/finishes/page.tsx',
  safety: '../../src/app/safety/page.tsx',
  conversion: '../../src/app/how-conversion-works/page.tsx',
};
const out = {};
for (const [key, path] of Object.entries(pages)) {
  const mod = await import(path);
  out[key] = renderToStaticMarkup(h(mod.default));
}
process.stdout.write(JSON.stringify(out));
