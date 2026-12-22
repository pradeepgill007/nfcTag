import { revalidateTag } from 'next/cache';
import { CODE, markReviewUsed } from '@/lib/clients';

const REVIEW_ID = /^[a-f0-9]{24}$/;

// Public: the tap page reports a copied review here so the page stops
// offering it. Carries only the client code and the review id.
export async function POST(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => null);
  const { code, id } = (body ?? {}) as { code?: unknown; id?: unknown };
  if (
    typeof code !== 'string' ||
    !CODE.test(code) ||
    typeof id !== 'string' ||
    !REVIEW_ID.test(id)
  ) {
    return new Response(null, { status: 400 });
  }
  try {
    // Unknown review: nothing changed, so no rebuild.
    if (await markReviewUsed(code, id)) {
      // Stale-while-revalidate: the next visitor gets the stored page at once.
      revalidateTag(`client-${code}`, 'max');
    }
  } catch (e) {
    console.error('Copy report failed', e);
  }
  return new Response(null, { status: 204 });
}
