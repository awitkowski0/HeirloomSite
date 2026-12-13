import { pageBreadcrumbScript } from '@/lib/page-breadcrumb';

/**
 * BreadcrumbList markup for a top-level page: Home > <page name>.
 *
 * Markup only. It renders no visible text, so the page copy (including the
 * legal pages) is untouched. Pricing App #55 a12.
 */
export default function BreadcrumbJsonLd({ name, path }: { name: string; path: string }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: pageBreadcrumbScript(name, path) }}
    />
  );
}
