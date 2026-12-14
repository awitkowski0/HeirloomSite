import Image from 'next/image';
import Link from 'next/link';
import {
  HUB_BUILDERS,
  HUB_BUILDERS_HEADING,
  HUB_BUILDERS_SUB,
  HUB_MORE_QUESTIONS,
  HUB_QUESTIONS,
  HUB_QUESTIONS_HEADING,
  HUB_WHY,
  HUB_WHY_HEADING,
  type Segment,
} from '@/lib/crib-hub-copy';

function Segments({ segments }: { segments: readonly Segment[] }) {
  return (
    <>
      {segments.map((s, i) =>
        typeof s === 'string' ? (
          s
        ) : (
          <Link key={i} href={s.href}>
            {s.text}
          </Link>
        )
      )}
    </>
  );
}

/**
 * Pricing App #387, v4 crib hub (Phil t2998u): builder cards, why solid
 * hardwood, and plain question paragraphs, below the product grid on
 * /products/cribs. Copy lives in src/lib/crib-hub-copy.ts.
 */
export default function CribHub() {
  return (
    <div className="ch-hub">
      <section className="ch-builders-sec" aria-labelledby="ch-builders-heading">
        <h2 id="ch-builders-heading" className="headline-md">
          {HUB_BUILDERS_HEADING}
        </h2>
        <p className="body-md text-on-surface-variant ch-sub">{HUB_BUILDERS_SUB}</p>
        <div className="ch-builders">
          {HUB_BUILDERS.map(b => (
            <Link key={b.name} className="ch-builder" href={b.href}>
              <span className="ch-builder-img">
                <Image
                  src={b.image.src}
                  alt={b.image.alt}
                  width={b.image.width}
                  height={b.image.height}
                  sizes="(max-width: 420px) 300px, (max-width: 767px) 34vw, 220px"
                />
              </span>
              <span className="ch-builder-txt">
                <span className="headline-md ch-builder-name">{b.name}</span>
                <span className="body-md text-on-surface-variant ch-builder-body">{b.body}</span>
                <span className="body-md ch-link">{b.linkText} &rarr;</span>
              </span>
            </Link>
          ))}
          {/* Kids Comfort builder card: coming soon, once Kids Comfort cribs are listed. */}
        </div>
      </section>

      <section className="ch-why" aria-labelledby="ch-why-heading">
        <h2 id="ch-why-heading" className="headline-md">
          {HUB_WHY_HEADING}
        </h2>
        {HUB_WHY.map((p, i) => (
          <p key={i} className="body-md text-on-surface-variant ch-p">
            <Segments segments={p} />
          </p>
        ))}
      </section>

      <section className="ch-questions" aria-labelledby="ch-questions-heading">
        <h2 id="ch-questions-heading" className="headline-md">
          {HUB_QUESTIONS_HEADING}
        </h2>
        {HUB_QUESTIONS.map(item => (
          <p key={item.q} className="body-md text-on-surface-variant ch-p">
            <strong>{item.q}</strong> {item.a}
          </p>
        ))}
        <p className="body-md ch-faq-more">
          <Link className="ch-link" href={HUB_MORE_QUESTIONS.href}>
            {HUB_MORE_QUESTIONS.text} &rarr;
          </Link>
        </p>
      </section>
    </div>
  );
}
