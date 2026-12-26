import { createHash, timingSafeEqual } from 'node:crypto';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';

const digest = (s: string) => createHash('sha256').update(s).digest();

export function isAdminRequest(authorization: string | null): boolean {
  const user = process.env.ADMIN_USER;
  const password = process.env.ADMIN_PASSWORD;
  if (!user || !password || !authorization) return false;
  const expected = `Basic ${Buffer.from(`${user}:${password}`).toString('base64')}`;
  return timingSafeEqual(digest(authorization), digest(expected));
}

// Second lock on the admin's data, in case proxy.ts is ever skipped. Reading
// the headers also keeps these pages rendered per request, never stored.
export async function requireAdmin(): Promise<void> {
  if (!isAdminRequest((await headers()).get('authorization'))) notFound();
}
