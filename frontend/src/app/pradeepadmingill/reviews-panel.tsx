'use client';

import { useActionState, useState } from 'react';
import type { Review } from '@/lib/clients';
import {
  addReviewAction,
  deleteReviewAction,
  writeReviewsAction,
  type ReviewActionState,
} from './review-actions';

const none: ReviewActionState = { error: '' };

export function ReviewsPanel({
  code,
  reviews,
}: {
  code: string;
  reviews: Review[];
}) {
  const [writeState, write, writing] = useActionState(
    writeReviewsAction.bind(null, code),
    none,
  );
  // Controlled, and cleared only on success, so a failed add keeps the text.
  const [text, setText] = useState('');
  const [addState, add, adding] = useActionState(
    async (prev: ReviewActionState, formData: FormData) => {
      const next = await addReviewAction(code, prev, formData);
      if (!next.error) setText('');
      return next;
    },
    none,
  );
  const unused = reviews.filter((r) => !r.used);
  const used = reviews.filter((r) => r.used);

  return (
    <section className="mx-auto flex w-full max-w-xl flex-col gap-4 p-4">
      <h2 className="text-lg font-semibold">Reviews</h2>
      <p>
        {unused.length} unused · {used.length} used
      </p>

      <form action={write} className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={writing}
          className="rounded bg-primary px-4 py-2 text-white disabled:opacity-50"
        >
          {writing ? 'Writing…' : 'Write 5 reviews'}
        </button>
        {writeState.error && (
          <p role="alert" className="text-red-700">
            {writeState.error}
          </p>
        )}
      </form>

      <form action={add} className="flex flex-col gap-2">
        <label className="flex flex-col gap-1">
          Add your own review
          <textarea
            name="text"
            required
            maxLength={1000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full rounded border p-2"
          />
        </label>
        {addState.error && (
          <p role="alert" className="text-red-700">
            {addState.error}
          </p>
        )}
        <button
          type="submit"
          disabled={adding}
          className="self-start rounded border px-4 py-2 disabled:opacity-50"
        >
          {adding ? 'Adding…' : 'Add'}
        </button>
      </form>

      <ul className="flex flex-col gap-3">
        {[...unused, ...used].map((r) => (
          <ReviewRow key={r.id} code={code} review={r} />
        ))}
      </ul>
    </section>
  );
}

function ReviewRow({ code, review }: { code: string; review: Review }) {
  const [state, remove, removing] = useActionState(
    deleteReviewAction.bind(null, code, review.id),
    none,
  );
  return (
    <li className="flex flex-col gap-2 rounded border p-3">
      <p className="whitespace-pre-line break-words">{review.text}</p>
      <form action={remove} className="flex flex-wrap items-center gap-3">
        <span className={review.used ? 'text-gray-500' : 'text-green-700'}>
          {review.used ? 'Used' : 'Unused'}
        </span>
        <button
          type="submit"
          disabled={removing}
          className="underline disabled:opacity-50"
        >
          {removing ? 'Deleting…' : 'Delete'}
        </button>
        {state.error && (
          <span role="alert" className="text-red-700">
            {state.error}
          </span>
        )}
      </form>
    </li>
  );
}
