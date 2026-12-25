// What a tap opens. Same names as PLANS in backend/src/clients/client.schema.ts.
// Prices appear only in these labels, so changing one is a change here alone.
export const PLANS = [
  {
    value: 'google',
    label: '€15 · Straight to Google',
    hint: 'A tap opens the shop’s Google review page.',
  },
  {
    value: 'page',
    label: '€25 · Page without reviews',
    hint: 'Logo, name and buttons. Saved reviews are kept, but hidden.',
  },
  {
    value: 'reviews',
    label: '€35 · Page with reviews',
    hint: 'Logo, name, reviews to copy, and buttons.',
  },
] as const;

export type Plan = (typeof PLANS)[number]['value'];

export const DEFAULT_PLAN: Plan = 'reviews';
