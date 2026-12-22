'use server';

import { headers } from 'next/headers';
import { refresh, revalidateTag } from 'next/cache';
import { isAdminRequest } from '@/lib/admin-auth';
import {
  addReview,
  deleteReview,
  writeReviewBatch,
  type SaveResult,
} from '@/lib/clients';

export type ReviewActionState = { error: string };

async function run(
  code: string,
  call: () => Promise<SaveResult>,
): Promise<ReviewActionState> {
  // Server Actions can be POSTed directly, so re-check auth here.
  if (!isAdminRequest((await headers()).get('authorization'))) {
    throw new Error('Unauthorized');
  }
  let result;
  try {
    result = await call();
  } catch (e) {
    const why = e instanceof Error ? e.message : String(e);
    return {
      error: `That didn't go through (${why}). The backend may be waking up: wait a minute, then try again.`,
    };
  }
  if (!result.ok) return { error: result.errors.join(' ') };
  // 'max', not updateTag: the next customer gets the stored page at once
  // instead of waiting on a sleeping backend. refresh() redraws this page.
  revalidateTag(`client-${code}`, 'max');
  refresh();
  return { error: '' };
}

// useActionState also passes the previous state and the form data; these
// two actions need neither.
export async function writeReviewsAction(
  code: string,
): Promise<ReviewActionState> {
  return run(code, () => writeReviewBatch(code));
}

export async function addReviewAction(
  code: string,
  _prev: ReviewActionState,
  formData: FormData,
): Promise<ReviewActionState> {
  const text = formData.get('text');
  return run(code, () =>
    addReview(code, typeof text === 'string' ? text.trim() : ''),
  );
}

export async function deleteReviewAction(
  code: string,
  id: string,
): Promise<ReviewActionState> {
  return run(code, () => deleteReview(code, id));
}
