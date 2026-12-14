/*
 * The "before you buy" lines shown directly under Add to Cart (Google Ads
 * Wave 6 landing-page audit, P1-2): where we deliver, how long the build takes,
 * and what happens to the deposit. On a phone these used to sit 51 to 63
 * percent down the page, below the button.
 *
 * Nothing here is new wording. Every sentence is the one the product details
 * block already publishes (src/lib/product-fact-block.ts) and the one delivery
 * sentence (src/lib/published-contact.ts). They are repeated as plain strings
 * rather than imported because product-fact-block pulls the catalogue and the
 * feed code into whatever imports it, and this is used by a client component.
 * tests/wave7-lp-qs-fixes.test.ts asserts each string still equals its source,
 * so the two cannot drift. The /returns page and its wording are not touched.
 */
import { RETURNS_LINK_TEXT, SHORT_RETURN_LINE } from '@/lib/return-policy-text';
import {
  DELIVERY_AREA_CONTACT_HREF,
  DELIVERY_AREA_CONTACT_TEXT,
  DELIVERY_AREA_SENTENCE,
} from '@/lib/published-contact';

/** Same as FACT_LEAD_TIME_OTO / FACT_LEAD_TIME_FQP in product-fact-block.ts. */
export const SUMMARY_LEAD_TIME_OTO = 'about 6 to 8 weeks, confirmed when you order.';
export const SUMMARY_LEAD_TIME_FQP = '10 to 14 weeks, confirmed when you order.';
/** The short returns line (locked wording); the full note is FACT_RETURNS in product-fact-block.ts. */
export const SUMMARY_RETURNS = SHORT_RETURN_LINE;

export interface SummaryLine {
  label: string;
  text: string;
  /** Phrase inside `text` that is a link, when there is one. */
  link?: { text: string; href: string };
}

/** Builder code from a SKU prefix ("OTO-1380-..." -> "OTO"), null when there is none. */
function skuPrefix(sku: string | null | undefined): string {
  return (sku ?? '').trim().split(/[\s-]/, 1)[0]?.toUpperCase() ?? '';
}

export function purchaseSummaryLines(sku: string | null | undefined): SummaryLine[] {
  const lines: SummaryLine[] = [
    {
      label: 'Delivery',
      text: DELIVERY_AREA_SENTENCE,
      link: { text: DELIVERY_AREA_CONTACT_TEXT, href: DELIVERY_AREA_CONTACT_HREF },
    },
  ];
  const code = skuPrefix(sku);
  if (code === 'OTO') lines.push({ label: 'Lead time', text: SUMMARY_LEAD_TIME_OTO });
  else if (code === 'FQP') lines.push({ label: 'Lead time', text: SUMMARY_LEAD_TIME_FQP });
  lines.push({ label: 'Returns', text: SUMMARY_RETURNS, link: { text: RETURNS_LINK_TEXT, href: '/returns' } });
  return lines;
}
