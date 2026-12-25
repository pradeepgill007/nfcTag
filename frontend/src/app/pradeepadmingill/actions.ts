'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { updateTag } from 'next/cache';
import { isAdminRequest } from '@/lib/admin-auth';
import { createClient, updateClient, type ClientInput } from '@/lib/clients';
import type { Plan } from '@/lib/plans';
import { googleUrlOf } from '../t/[code]/link-button';

export type FormState = { errors: string[] };

const text = (v: FormDataEntryValue | null) =>
  typeof v === 'string' ? v.trim() : '';

export async function saveClient(
  code: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  // Server Actions can be POSTed directly, so re-check auth here.
  if (!isAdminRequest((await headers()).get('authorization'))) {
    throw new Error('Unauthorized');
  }

  const labels = formData.getAll('buttonLabel');
  const urls = formData.getAll('buttonUrl');
  const buttons = labels
    .map((l, i) => ({ label: text(l), url: text(urls[i] ?? null) }))
    .filter((b) => b.label || b.url);

  const input: ClientInput = {
    name: text(formData.get('name')),
    category: text(formData.get('category')),
    subCategory: text(formData.get('subCategory')),
    location: text(formData.get('location')),
    aiNotes: text(formData.get('aiNotes')),
    buttons,
    theme: text(formData.get('theme')),
    plan: text(formData.get('plan')) as Plan, // the backend checks it
    active: formData.get('active') === 'on',
  };

  if (input.plan === 'google' && !googleUrlOf(buttons)) {
    return {
      errors: [
        'Straight to Google needs a button with the shop’s Google review link. Add one, then save.',
      ],
    };
  }

  const file = formData.get('logo');
  if (file instanceof File && file.size > 0) {
    input.logo = {
      contentType: file.type,
      base64: Buffer.from(await file.arrayBuffer()).toString('base64'),
    };
  } else if (formData.get('removeLogo') === 'on') {
    input.logo = null;
  }

  let result;
  try {
    result = code ? await updateClient(code, input) : await createClient(input);
  } catch (e) {
    const why = e instanceof Error ? e.message : String(e);
    return {
      errors: [
        `Save didn't go through (${why}). The backend may be waking up: wait a minute, then press Save again.`,
      ],
    };
  }
  if (!result.ok) return { errors: result.errors };

  updateTag(`client-${result.client.code}`);
  redirect(`/t/${result.client.code}`);
}
