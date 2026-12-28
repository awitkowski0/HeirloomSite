import type { Metadata } from 'next';
import { socialMeta } from '@/lib/social-meta';
import Link from 'next/link';
import { orderGoesToBuilderText } from '@/lib/return-policy-text';

// Q#-dependent copy, one place each (FQP: Q4, Q7).
const Q = {
  q4: `Fisher's is one of three builders Heirloom resells. We introduce it here in its own words.`,
  q7: `For a Fisher's wood, stain or hardware choice that is not on our product pages, contact us with what you have in mind.`,
};

export const metadata: Metadata = {
  title: { absolute: "Fisher's Quality Products Cribs | Heirloom Cribs & More" },
  description:
    "Solid hardwood convertible cribs from Fisher's Quality Products, made to order in PA in brown maple and 11 stains. Read its story and order with us.",
  alternates: { canonical: '/builders/fishers-quality-products' },
  ...socialMeta({ path: '/builders/fishers-quality-products', title: "Fisher's Quality Products Cribs | Heirloom Cribs & More" }),
};

/*
 * Moved verbatim from src/app/builders/fishers-quality-products/page.tsx when the builder pages
 * became stores (src/app/builders/[builder]/). `Banner` is the page's header,
 * shown on the store home; `Story` is the page's body, shown under the store's
 * collections. The copy is unchanged.
 */
export function Banner() {
  return (
    <header className="builder-header">
      <div className="builder-header__text">
        <p className="label-caps text-on-surface-variant">Our builders</p>
        <h1 className="headline-xl">Fisher's Quality Products</h1>
        <p className="body-lg builder-header__sub">
          {`A shop that describes itself as family-owned, which began with one line of cribs in 2010 and now makes convertible cribs, changing tables, chests and nightstands. You order through Heirloom Cribs & More, and we handle everything from the confirmation call to delivery day.`}
        </p>
        <Link href="/contact" className="button-primary">Get Personal Assistance</Link>
        <p className="builder-header__contact">
          <a href="tel:+14842931840">(484) 293-1840</a>
          {` · `}
          <a href="mailto:heirloomcribs.care@heirloomcribsandmore.com">heirloomcribs.care<wbr />@heirloomcribsandmore.com</a>
        </p>
      </div>
      {/* Photo gate: the FQF-107MA header photo ships only after the /product/changing-table-6-drawer image swap. Until then, a text panel. */}
      <div className="builder-panel">
        <blockquote>
          <p>{`"We started very small out of our home shop, manufacturing just one line of cribs in 2010."`}</p>
          <cite>{`Fisher's Quality Products`}</cite>
        </blockquote>
      </div>
    </header>
  );
}

export function Story() {
  return (
    <div className="doc-page">
      <hr className="doc-rule" />
      <section>
        <h2 className="headline-md">How Fisher's started</h2>
        <p>{`Fisher's describes itself as "a family-owned business." This is how it began:`}</p>
        <blockquote>
          <p>{`"While working for a local woodshop for over 10 years, we noticed an increased demand for cribs coming into the shop."`}</p>
        </blockquote>
        <blockquote>
          <p>
            {`"So, owner Joseph Fisher decided to start his own business … We started very small out of our home shop, manufacturing just one line of cribs in 2010. We have worked our way up to manufacturing a full line of convertible cribs, convertible changing tables, chests of drawers, and night stands."`}
          </p>
          <cite>{`Fisher's Quality Products, from its profile on All American Wholesalers`}</cite>
        </blockquote>
        <p>{`Fisher's business address is in Quarryville, Pennsylvania.`}</p>
        <p>{Q.q4}</p>
      </section>

      <section>
        <h2 className="headline-md">Made in PA, in solid hardwood</h2>
        <p>
          {`Fisher's Quality Products pieces are made in PA. Every Fisher's crib on our site is a solid hardwood convertible crib, listed in brown maple, and each one is built to order after you choose it rather than pulled from a warehouse shelf. That is why the lead time is longer than a store-bought crib: your crib is stained in the finish you pick and then built for your order.`}
        </p>
        <p>
          {`Solid hardwood matters on a convertible crib for a practical reason. The same frame is taken apart and put back together as it changes from a crib to a toddler bed or day bed and then to a full-size bed, so the wood and the joints have to hold up to more than one assembly. Brown maple is a dense hardwood that takes stain evenly, which is why it is the wood we list for every Fisher's piece.`}
        </p>
        <p>
          {`Heirloom Cribs & More resells cribs from Amish and craft builders, and Fisher's is one of three builders we work with, alongside Old Town Oak and Kids Comfort. We are the reseller, not the factory: you order through us, and we place the order with Fisher's and look after it from the first call to delivery day.`}
        </p>
      </section>

      <section>
        <h2 className="headline-md">The seven Fisher's cribs</h2>
        <p>{`Each crib below is a convertible design in brown maple, made to order in PA. Open a product page for photos of every stain, the conversion kits for that model and its price.`}</p>
        <ul>
          <li><Link href="/product/arched-top" className="doc-link">Arched Top</Link>{` - a gently curved headboard that softens the room; a 4-in-1 design that converts with one kit to a toddler bed or day bed, and then to a full-size bed.`}</li>
          <li><Link href="/product/bloomington" className="doc-link">Bloomington</Link>{` - classic, warm lines for everyday use; one conversion kit makes it a toddler bed or day bed, and a full-size bed after that.`}</li>
          <li><Link href="/product/darlington" className="doc-link">Darlington</Link>{` - graceful detailing on a sturdy hardwood frame, in a 4-in-1 design.`}</li>
          <li><Link href="/product/hudson" className="doc-link">Hudson</Link>{` - clean, contemporary lines on a 4-in-1 convertible crib, modern without feeling cold.`}</li>
          <li><Link href="/product/mission" className="doc-link">Mission</Link>{` - inspired by the early 20th-century Arts and Crafts movement, with clean geometric lines, vertical slats and bold square posts.`}</li>
          <li><Link href="/product/moyerton" className="doc-link">Moyerton</Link>{` - rustic panel details for a cozy, farmhouse feel.`}</li>
          <li><Link href="/product/princeton" className="doc-link">Princeton</Link>{` - timeless raised-panel style with your choice of stain.`}</li>
        </ul>
        <p>
          {`Two Fisher's case pieces sit beside the cribs: the `}
          <Link href="/product/changing-table-6-drawer" className="doc-link">6-drawer changing table</Link>
          {` and the `}
          <Link href="/product/nightstand-2-drawer" className="doc-link">2-drawer nightstand</Link>
          {`. Fisher's says its changing tables have a removable top, so they can later be used as dressers. To compare these cribs with the rest of our range, see all `}
          <Link href="/products/cribs" className="doc-link">solid hardwood convertible cribs</Link>
          {`.`}
        </p>
      </section>

      <section>
        <h2 className="headline-md">Built to change with your child</h2>
        <p>
          {`Fisher's states: "We know how difficult and expensive it can be to transition children from cribs, to toddler beds, to day beds, to full sized beds, so we make it easy."`}
        </p>
        <p>{`Its conversion kits, as Fisher's describes them:`}</p>
        <ul>
          <li>{`"Toddler Bed/Day Bed Conversion Kits include day bed frame, toddler bed rail, and hardware"`}</li>
          <li>{`"Our Full Size Bed Conversion Kit includes bed rails, slats, and hardware"`}</li>
        </ul>
        <p>
          {`Its catalog marks these "Conversions Sold Separately." Many families add the kits to the crib order so they are stained with the crib; you can also add them later, when your child is ready. Each crib's product page lists the kits made for it, and the full crib range is on our convertible cribs page.`}
        </p>
      </section>

      <section>
        <h2 className="headline-md">Woods and finishes</h2>
        <p>
          {`On our site, Fisher's cribs are listed in brown maple, with eleven stains to choose from: Antique Slate, Driftwood, Frost, Fruitwood, Harvest, MX, Natural, Provincial, Seely, Smoke and Washington.`}
        </p>
        <p>
          {`Fisher's catalog shows pieces in Tundra, Antique Slate, Asbury, Husk and "341 White Paint," and tells buyers to "Ask About Our Stain Color & Hardware Choices."`}
        </p>
        <p>
          {`Stain on maple varies a little from board to board, which is part of the character of real wood. If you plan to add the changing table or nightstand, order them in the same stain so the pieces read as one set. ${Q.q7} More on how woods and stains work: `}
          <Link href="/woods-and-finishes" className="doc-link">Woods and finishes</Link>
          {`.`}
        </p>
      </section>

      <section>
        <h2 className="headline-md">Lead time and delivery</h2>
        <p>
          {`Fisher's lead time is 10 to 14 weeks, the longest of our three builders, and we confirm it when you order. If you are working toward a due date, tell us your target month through Get Personal Assistance before you order, and we will help you plan around it.`}
        </p>
        <p>
          {`We ship in PA, NJ and MD. Contact us for shipping in other states. Shipping is charged separately. Curbside delivery brings your order to the curb; White Glove delivery brings it inside and assembles it, and assembly comes only with White Glove. See `}
          <Link href="/shipping" className="doc-link">Delivery</Link>
          {` for how each method works.`}
        </p>
      </section>

      <section>
        <h2 className="headline-md">What we handle on a Fisher's order</h2>
        <ul>
          <li>{`We read your order and call to confirm the stain, the kit list, and the delivery. Nothing is charged until you pay the deposit invoice.`}</li>
          <li>{`We send a Stripe invoice for the 50% deposit. ${orderGoesToBuilderText("Fisher's")}`}</li>
          <li>{`When your furniture is ready, we contact you to schedule delivery by Curbside or White Glove.`}</li>
          <li>{`If anything arrives damaged, we arrange the repair or replacement with Fisher's and handle the carrier claim.`}</li>
        </ul>
        <p>
          {`The full order steps are on `}
          <Link href="/about-heirloom#how-an-order-works" className="doc-link">About Us</Link>
          {`. Questions about a Fisher's crib before you order? `}
          <Link href="/contact" className="doc-link">Get Personal Assistance</Link>
          {`.`}
        </p>
      </section>
    </div>
  );
}
