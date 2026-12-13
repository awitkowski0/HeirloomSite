import { breadcrumbJsonLd, jsonLdScript } from '@/lib/seo';

/**
 * Serialized BreadcrumbList for a top-level page: Home > <page name>.
 * Used by src/components/seo/BreadcrumbJsonLd.tsx. Pricing App #55 a12.
 */
export function pageBreadcrumbScript(name: string, path: string): string {
  return jsonLdScript(
    breadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name, path },
    ])
  );
}
