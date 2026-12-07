import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getGuides } from '@/content/guides';
import { findGuide } from '@/lib/soro/guides';
import { guideMetadata } from '@/lib/guides';
import GuideArticle from '@/components/guides/GuideArticle';
import '../guides.css';

type Params = { slug: string };

// Repo guides are built ahead of time. A guide Soro posted to /api/soro is
// rendered the first time it is asked for, then served as a static page and
// refreshed when it is posted again (the route handler revalidates it) or at
// the latest every 10 minutes. Anything that is neither is a real 404. Nothing
// here reads a request: the route stays static (ISR), never a dynamic one.
export const dynamicParams = true;
export const revalidate = 600;

export function generateStaticParams(): Params[] {
  return getGuides().map(g => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = await findGuide(slug);
  return guide ? guideMetadata(guide) : {};
}

export default async function GuidePage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const guide = await findGuide(slug);
  if (!guide) notFound();
  return <GuideArticle guide={guide} />;
}
