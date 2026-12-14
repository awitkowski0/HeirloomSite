/**
 * Published phone, email, and the ADDR-1 warehouse footer line from
 * Pricing App #269 comment 7064181111 (Director PROOF-2 7064327144;
 * Phil t2095u / CONTACT-1). The warehouse street is shown only in the
 * footer. The service-area sentence is reused on /contact (no street).
 * The family-owned line stays in the footer on this branch (HeirloomSite #158).
 */
export const PUBLISHED_PHONE = '(484) 293-1840';
export const PUBLISHED_PHONE_TEL = '+14842931840';
export const PUBLISHED_EMAIL = 'HeirloomCribs.Care@HeirloomCribsandMore.com';

/** Approved footer replacement (#269 / 7064327144). Includes the delivery sentence. */
export const WAREHOUSE_FOOTER_LINE =
  "Warehouse: 4651 A Hanoverville Rd, Bethlehem, PA 18020. We ship to PA, NJ and MD. Contact us for shipping in other states.";

/** Service-area sentence for /contact (no street). Same as the one delivery-area sentence (Phil t2506u). */
export const SERVICE_AREA_LINE =
  'We ship to PA, NJ and MD. Contact us for shipping in other states.';

/**
 * One family-owned line added to the existing footer tagline (Phil t2095u:
 * not more than two lines added). Women-owned is existing approved wording.
 * LanguageTool en-US: 0 matches.
 */
export const FOOTER_FAMILY_OWNED_LINE =
  'Heirloom Cribs & More is a family-owned, women-owned shop.';

/** Public Instagram profile. Used as a footer link only. */
export const INSTAGRAM_URL = 'https://www.instagram.com/heirloomcribs/';

/**
 * Public Facebook Page URL (Phil t2981u). Same Page as the Organization
 * `sameAs` entry in src/lib/seo.ts. Empty/null renders nothing in the footer.
 */
export const FACEBOOK_URL: string | null = 'https://www.facebook.com/heirloomcribsandmore/';

/**
 * The one delivery-area sentence (Phil t2506u, relayed by CoS Dec 4, 1:48 PM ET).
 * Used in the footer (inside WAREHOUSE_FOOTER_LINE), on /shipping and on product
 * pages. "Contact us" links to /contact.
 */
export const DELIVERY_AREA_SENTENCE =
  'We ship to PA, NJ and MD. Contact us for shipping in other states.';
export const DELIVERY_AREA_CONTACT_TEXT = 'Contact us';
export const DELIVERY_AREA_CONTACT_HREF = '/contact';

/**
 * Assembly line (HeirloomSite #411 S4), approved by Phil t2506u exactly as drafted
 * on the Dec 4 review page. Shown on /shipping and in the product delivery assurance.
 */
export const ASSEMBLY_LOCAL_LIMITS_LINE =
  'Assembly may not be available everywhere our delivery partners go, because of local limits. Please contact us for full shipping and delivery details before you order.';
