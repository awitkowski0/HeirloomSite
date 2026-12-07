import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAllGuides } from '@/lib/soro/guides';
import { guidesIndexMetadata } from '@/lib/guides';
import GuideIndex from '@/components/guides/GuideIndex';
import './guides.css';

export const revalidate = 600;

export async function generateMetadata(): Promise<Metadata> {
  const guides = await getAllGuides();
  // No guides yet: the page renders as a 404 (Next adds noindex itself).
  return guides.length > 0 ? guidesIndexMetadata(guides) : {};
}

/*
 * The index of every guide (repo guides plus those Soro posted). While there
 * are none it answers 404, so an
 * empty, thin page is never served or indexed.
 */
export default async function GuidesIndexPage() {
  const guides = await getAllGuides();
  if (guides.length === 0) notFound();
  return <GuideIndex guides={guides} />;
}
