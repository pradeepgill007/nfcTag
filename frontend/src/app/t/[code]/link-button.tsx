import type { Button } from '@/lib/clients';

type Brand = 'google' | 'instagram';

function brandOf(url: string): Brand | null {
  const host = new URL(url).hostname;
  if (/(^|\.)(google\.[a-z.]+|g\.page|goo\.gl)$/.test(host)) return 'google';
  if (/(^|\.)(instagram\.com|instagr\.am)$/.test(host)) return 'instagram';
  return null;
}

const look: Record<Brand | 'other', string> = {
  google: 'border border-gray-300 bg-white text-gray-800',
  instagram:
    'bg-[linear-gradient(45deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888)] text-white',
  other: 'bg-primary text-white',
};

export function LinkButton({ label, url }: Button) {
  const brand = brandOf(url);
  return (
    <a
      href={url}
      className={`flex items-center justify-center gap-3 rounded-xl px-5 py-3.5 font-semibold shadow-md transition active:scale-[0.98] ${look[brand ?? 'other']}`}
    >
      {brand === 'google' && <GoogleLogo />}
      {brand === 'instagram' && <InstagramLogo />}
      <span className="min-w-0 whitespace-pre-line break-words">{label}</span>
    </a>
  );
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="size-6 shrink-0" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

function InstagramLogo() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-6 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="5.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="17.6" cy="6.4" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}
