'use client';

import { useRef, useState } from 'react';
import type { PublicReview } from '@/lib/clients';
import { copyText } from '@/lib/copy';

type Shown = PublicReview & { backup: boolean };

// Marks the review used so the page stops offering it. A plain-text beacon
// survives the jump to Google; the route parses it as JSON.
function report(code: string, id: string) {
  const body = JSON.stringify({ code, id });
  if (navigator.sendBeacon?.('/api/copied', body)) return;
  fetch('/api/copied', { method: 'POST', body, keepalive: true }).catch(
    () => {},
  );
}

export function Reviews({
  code,
  reviews,
  backupReviews,
  googleUrl,
}: {
  code: string;
  reviews: PublicReview[];
  backupReviews: PublicReview[];
  googleUrl?: string;
}) {
  // The backend already picked these, so they're in the stored HTML and
  // nothing moves when the page loads. Backups are already used, so copying
  // one sends no report.
  const shown: Shown[] = [
    ...reviews.map((r) => ({ ...r, backup: false })),
    ...backupReviews.map((r) => ({ ...r, backup: true })),
  ];
  const [toast, setToast] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function copy(review: Shown) {
    if (!review.backup) report(code, review.id);
    const ok = await copyText(review.text);
    setCopied(ok ? review.id : null);
    setToast(
      !ok
        ? 'Kopieren fehlgeschlagen. Text gedrückt halten, um ihn zu kopieren.'
        : googleUrl
          ? 'Kopiert! Google wird geöffnet, dort den Text einfügen.'
          : 'Kopiert! Jetzt unten auf einen Button tippen und den Text einfügen.',
    );
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setToast('');
      setCopied(null);
    }, 4000);
    if (ok && googleUrl) {
      setTimeout(() => window.location.assign(googleUrl), 500);
    }
  }

  return (
    <>
      <ul className="flex w-full flex-col gap-3">
        {shown.map((review) => (
          <li key={review.id}>
            <div
              onClick={() => copy(review)}
              className="flex cursor-pointer flex-col gap-2 rounded-lg border border-(--line) bg-white p-4 text-left"
            >
              <p className="whitespace-pre-line break-words select-text">
                {review.text}
              </p>
              <button
                type="button"
                className={`flex h-10 items-center gap-1.5 self-end rounded-full px-6 text-sm font-medium transition-all duration-300 active:scale-95 ${
                  copied === review.id
                    ? 'animate-pop bg-green-100 text-green-800'
                    : 'bg-white text-primary shadow-md'
                }`}
              >
                {copied === review.id ? <CheckIcon /> : <CopyIcon />}
                {copied === review.id ? 'Kopiert' : 'Kopieren'}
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
          <span className="inline-block rounded bg-green-600 px-4 py-2 text-white">
            {toast}
          </span>
        )}
      </div>
    </>
  );
}

function CopyIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}
