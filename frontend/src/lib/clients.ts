import 'server-only';
import type { Plan } from './plans';

export interface Button {
  label: string;
  url: string;
}

export interface Logo {
  contentType: string;
  base64: string;
}

export interface PublicReview {
  id: string;
  text: string;
}

export interface Review extends PublicReview {
  used: boolean;
}

export interface ClientBase {
  code: string;
  name: string;
  buttons: Button[];
  theme: string;
  plan: Plan;
  active: boolean;
  logo?: Logo;
}

// What the tap page shows: up to 3 unused reviews picked at random by the
// backend, with used ones as backups filling any empty slots.
export interface PublicClient extends ClientBase {
  reviews: PublicReview[];
  backupReviews: PublicReview[];
}

export interface Client extends ClientBase {
  reviews: Review[];
  category: string;
  subCategory: string;
  location: string;
  aiNotes: string;
}

export interface ClientSummary {
  code: string;
  name: string;
  category: string;
  subCategory: string;
  plan: Plan;
  active: boolean;
  updatedAt: string;
  unusedCount: number;
}

export const CODE = /^[a-z0-9]{6}$/;

async function api(path: string, init: RequestInit = {}): Promise<Response> {
  const base = process.env.BACKEND_URL?.replace(/\/+$/, '');
  const key = process.env.ADMIN_API_KEY;
  if (!base || !key) {
    throw new Error(
      'BACKEND_URL and ADMIN_API_KEY must be set (see frontend/.env.example)',
    );
  }
  return fetch(`${base}${path}`, {
    ...init,
    headers: {
      ...(init.body ? { 'content-type': 'application/json' } : {}),
      'x-admin-key': key,
    },
  });
}

export async function getPublicClient(
  code: string,
): Promise<PublicClient | null> {
  // no-store: the tap page stores the answer itself. Otherwise a local build
  // also keeps it on disk for 15 minutes, and a rebuild shows the old plan.
  const res = await api(`/clients/${code}`, { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GET /clients/${code} failed: ${res.status}`);
  return res.json();
}

export async function listClients(): Promise<ClientSummary[]> {
  const res = await api('/admin/clients');
  if (!res.ok) throw new Error(`GET /admin/clients failed: ${res.status}`);
  return res.json();
}

export type ClientInput = {
  name: string;
  category: string;
  subCategory: string;
  location: string;
  aiNotes: string;
  buttons: Button[];
  theme: string;
  plan: Plan;
  active: boolean;
  logo?: Logo | null;
};

export type SaveResult =
  { ok: true; client: Client } | { ok: false; errors: string[] };

export async function getClientForAdmin(code: string): Promise<Client | null> {
  const res = await api(`/admin/clients/${encodeURIComponent(code)}`);
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`GET /admin/clients/${code} failed: ${res.status}`);
  }
  return res.json();
}

// 400: validation, 404: client or review gone, 502: the AI failed. Each
// carries a message the admin can read.
async function toSaveResult(res: Response, what: string): Promise<SaveResult> {
  if ([400, 404, 502].includes(res.status)) {
    // Render's proxy can answer with an HTML page: no message, so it falls
    // through to the "failed" error below.
    const body = await res.json().catch(() => null);
    if (body?.message) {
      return { ok: false, errors: [body.message].flat().map(String) };
    }
  }
  if (!res.ok) throw new Error(`${what} failed: ${res.status}`);
  return { ok: true, client: await res.json() };
}

export async function createClient(input: ClientInput): Promise<SaveResult> {
  const res = await api('/admin/clients', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return toSaveResult(res, 'POST /admin/clients');
}

export async function updateClient(
  code: string,
  input: ClientInput,
): Promise<SaveResult> {
  const res = await api(`/admin/clients/${encodeURIComponent(code)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return toSaveResult(res, `PATCH /admin/clients/${code}`);
}

export async function writeReviewBatch(code: string): Promise<SaveResult> {
  const path = `/admin/clients/${encodeURIComponent(code)}/reviews/write`;
  return toSaveResult(await api(path, { method: 'POST' }), `POST ${path}`);
}

export async function addReview(
  code: string,
  text: string,
): Promise<SaveResult> {
  const path = `/admin/clients/${encodeURIComponent(code)}/reviews`;
  const res = await api(path, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
  return toSaveResult(res, `POST ${path}`);
}

export async function deleteReview(
  code: string,
  id: string,
): Promise<SaveResult> {
  const path = `/admin/clients/${encodeURIComponent(code)}/reviews/${encodeURIComponent(id)}`;
  return toSaveResult(await api(path, { method: 'DELETE' }), `DELETE ${path}`);
}

// False when the review or client is gone (404), so nothing was marked.
export async function markReviewUsed(
  code: string,
  id: string,
): Promise<boolean> {
  const path = `/admin/clients/${code}/reviews/${id}/used`;
  const res = await api(path, { method: 'POST' });
  if (res.status === 404) return false;
  if (!res.ok) throw new Error(`POST ${path} failed: ${res.status}`);
  return true;
}

export function tagUrl(code: string): string {
  // SITE_URL is the address written on the tags, such as https://example.com.
  const site =
    process.env.SITE_URL?.replace(/\/+$/, '') || 'http://localhost:3000';
  return `${site}/t/${code}`;
}
