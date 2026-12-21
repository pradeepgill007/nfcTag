import 'server-only';

export interface Button {
  label: string;
  url: string;
}

export interface Logo {
  contentType: string;
  base64: string;
}

export interface Client {
  code: string;
  name: string;
  reviews: string[];
  buttons: Button[];
  active: boolean;
  logo?: Logo;
}

export interface ClientSummary {
  code: string;
  name: string;
  active: boolean;
  updatedAt: string;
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

export async function getPublicClient(code: string): Promise<Client | null> {
  const res = await api(`/clients/${code}`);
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
  reviews: string[];
  buttons: Button[];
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

async function toSaveResult(res: Response, what: string): Promise<SaveResult> {
  if (res.status === 400) {
    const { message } = await res.json();
    return { ok: false, errors: [message].flat().map(String) };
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

export function tagUrl(code: string): string {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return `${host ? `https://${host}` : 'http://localhost:3000'}/t/${code}`;
}
