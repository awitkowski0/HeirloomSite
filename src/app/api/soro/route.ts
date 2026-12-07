import { revalidatePath } from 'next/cache';
import { handleDelete, handleGet, handlePost, liveDeps } from '@/lib/soro/handlers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Soro's post endpoint: https://heirloomcribsandmore.com/api/soro. See src/lib/soro/handlers.ts. */
const deps = liveDeps(path => revalidatePath(path));

export const GET = (req: Request) => handleGet(req);
export const POST = (req: Request) => handlePost(req, deps);
export const DELETE = (req: Request) => handleDelete(req, deps);
