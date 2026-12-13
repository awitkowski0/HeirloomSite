import type { Metadata } from 'next';
import ContactPageForm from '@/components/contact/ContactPageForm';
import { SUPPORT_INBOX } from '@/lib/email';
import Link from 'next/link';
import { PUBLISHED_PHONE, SERVICE_AREA_LINE } from '@/lib/published-contact';
import { DEFAULT_OG_IMAGE, DEFAULT_OG_IMAGE_URL } from '@/lib/seo';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';

export const metadata: Metadata = {
  title: 'Contact Us',
  description:
    'Reach Heirloom Cribs & More by email or phone about an order, a repair, or a question about our furniture.',
  alternates: { canonical: '/contact' },
  openGraph: {
    url: '/contact',
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    images: [DEFAULT_OG_IMAGE_URL],
  },
};

/* The same address /api/inquiry delivers to - one literal, two readers. */
const EMAIL = SUPPORT_INBOX;
const PHONE = PUBLISHED_PHONE;

/* Static on purpose: reading the query string here would make /contact render on
   every request. The form reads the UTM tags from the URL in the browser when
   it is submitted. */
export default function ContactPage() {
  return (
    <div className="container contact-page">
      <BreadcrumbJsonLd name="Contact Us" path="/contact" />
      <header className="page-header">
        <h1 className="headline-lg text-primary">Contact Us</h1>
        <p className="body-md text-on-surface-variant">
          Send us a message about an order, a repair, or a question about our furniture.
        </p>
      </header>

      {/* These were <h2 className="label-caps"> for the single words "Email" and
          "Phone" - 12px field labels masquerading as section headings. They are
          definition terms, not headings. */}
      <dl className="contact-cards">
        <div className="contact-card">
          <span className="material-symbols-outlined text-primary" aria-hidden="true">mail</span>
          <dt className="label-caps">Email</dt>
          <dd className="body-md">
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </dd>
        </div>
        <div className="contact-card">
          <span className="material-symbols-outlined text-primary" aria-hidden="true">call</span>
          <dt className="label-caps">Phone</dt>
          <dd className="body-md">
            <a href={`tel:${PHONE.replace(/[^\d+]/g, '')}`}>{PHONE}</a>
          </dd>
        </div>
      </dl>

      <p className="body-md text-on-surface-variant">
        {SERVICE_AREA_LINE.split('Contact us')[0]}
        <Link href="/contact">Contact us</Link>
        {SERVICE_AREA_LINE.split('Contact us')[1]}
      </p>
      <p className="body-md text-on-surface-variant">
        <a href="#contact-us-form">Contact Us</a>
        {' — use the form below to send us a message.'}
      </p>

      <ContactPageForm email={EMAIL} />
    </div>
  );
}
