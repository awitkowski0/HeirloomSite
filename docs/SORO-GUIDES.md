# Soro guides: how articles reach /guides

Soro writes the article and posts it straight to the site. No pull request, no
git write, no repo token. Nothing is stored unless the shared secret matches.

## The path

1. Soro posts one article to `https://heirloomcribsandmore.com/api/soro`.
2. The route checks the shared secret (constant-time compare). No secret set on
   the site means every call is refused.
3. The article is checked: banned wording, headings, links, one featured image.
   A hit holds the article (HTTP 422) with a plain error and the line.
4. The article is saved to the site store (Upstash Redis / Vercel KV) over its
   REST API. The `/guides` pages and `/sitemap.xml` are refreshed.
5. `/guides/<slug>` serves it as a static page (ISR, refreshed on every post and
   at the latest every 10 minutes). Canonical and `og:url` are on
   `https://heirloomcribsandmore.com`, never a `*.vercel.app` host.

Guides kept in the repo (`src/content/guides`) win any slug clash. A post can
never replace `how-to-clean-a-wooden-crib` or a repo guide.

## Setup (set by Phil or Host Ops, never by a bot)

| What | Name | Where |
| --- | --- | --- |
| Shared secret (pick a long random value) | `SORO_WEBHOOK_SECRET` | Vercel env, Production (and Preview to test) |
| Store URL | `KV_REST_API_URL` | Vercel env, from the Upstash integration |
| Store token | `KV_REST_API_TOKEN` | Vercel env, from the Upstash integration |
| Soro integration URL | `https://heirloomcribsandmore.com/api/soro` | pasted in Soro |
| Soro key | the same value as `SORO_WEBHOOK_SECRET` | pasted in Soro |

Create an Upstash Redis database in the Vercel Marketplace (Storage tab) and
attach it to this project. Vercel adds the two `KV_REST_API_*` names itself.
`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are read as the same
pair. Without the store, or without the secret, the site builds and runs as
before and `/api/soro` answers 503.

## What Soro sends

Soro's own Next.js/webhook screen is not public, so this follows the one Soro
publish format that is: its WordPress connector. Confirm the names on Soro's
integration screen before switching it on.

- Header: `X-Soro-Key: <secret>` or `Authorization: Bearer <secret>`.
- `POST` JSON: `title`, `content` (HTML or Markdown), `status`, `slug`,
  `meta_description` (or `excerpt`), `meta_title`, `soro_article_id`,
  `featured_image_url`, `featured_image_alt`, `published_at`.
- `status` must be `publish` to go live. `draft`, `pending`, `private` or a
  missing status answers 202 and stores nothing.
- A second post with the same `soro_article_id` updates the same page and keeps
  its web address and first publish date.
- `GET` (with the key) is the connection check. `DELETE` with `{"slug": "..."}`
  or `?slug=` takes an article down.

## Rules the route enforces

- Banned wording is held, not stored: certified, WBE, handcrafted, crafted,
  craftsmanship, nationwide, match / matching / matched, free shipping, the
  street address, any phone number, in-home assembly, assembly without White
  Glove, shipping or delivery to a state other than PA, NJ or MD, dollar
  shipping rates, "Kid's Comfort" with an apostrophe (it is "Kids Comfort"),
  unattributed safety claims. Wood names (cherry, oak, red oak, white oak)
  are allowed, since custom orders can request them (Phil, Dec 10 2026, Soro
  rules review). Any
  "we ship to" must use the exact SHIPTO-1 sentence: "We ship to PA, NJ and MD.
  Contact us for shipping in other states."
- Real product photos only. The one featured image is used only if it is a
  photo from this site's catalogue (`/data/products/<product>/<file>.jpg`) that
  loads from the live site. Any other address is dropped with a warning in the
  response. Images inside the body are always dropped. AI-looking file names
  are refused. The social image falls back to the site default.
- Scripts, event handlers and outside links are stripped (link text stays).
- Headings, lists, tables, FAQ (an `h2` named FAQ with `h3` questions) and
  internal links are kept.

## Not covered

Instagram and Facebook posting are separate. Soro should stay on draft/approval
until Phil gives his GO.
