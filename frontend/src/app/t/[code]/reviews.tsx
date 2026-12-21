'use client';

import { useRef, useState } from 'react';
import { copyText } from '@/lib/copy';

export function Reviews({ reviews }: { reviews: string[] }) {
  const [toast, setToast] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function copy(text: string) {
    const ok = await copyText(text);
    setToast(
      ok
        ? 'Kopiert! Jetzt unten auf einen Button tippen und den Text einfügen.'
        : 'Kopieren fehlgeschlagen. Text gedrückt halten, um ihn zu kopieren.',
    );
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(''), 4000);
  }

  return (
    <>
      <ul className="flex w-full flex-col gap-3">
        {reviews.map((review, i) => (
          <li key={i}>
            <div
              onClick={() => copy(review)}
              className="flex cursor-pointer flex-col gap-2 rounded-lg border border-zinc-300 p-4 text-left"
            >
              <p className="whitespace-pre-line break-words select-text">
                {review}
              </p>
              <button
                type="button"
                className="self-end rounded bg-primary px-3 py-1 text-sm text-white"
              >
                Kopieren
              </button>
            </div>
          </li>
        ))}
      </ul>
      <div
        aria-live="polite"
        className="fixed inset-x-4 bottom-4 text-center text-sm"
      >
        {toast && (
          <span className="inline-block rounded bg-primary-dark px-4 py-2 text-white">
            {toast}
          </span>
        )}
      </div>
    </>
  );
}
