'use client';

import { startTransition, useActionState, useState } from 'react';
import { CATEGORY_GROUPS } from '@/lib/categories';
import type { Client } from '@/lib/clients';
import { DEFAULT_PLAN, PLANS } from '@/lib/plans';
import { DEFAULT_THEME, THEMES } from '@/lib/themes';
import { googleUrlOf, LinkButton } from '../t/[code]/link-button';
import { Reviews } from '../t/[code]/reviews';
import type { FormState } from './actions';

const MAX_LOGO = 614400;
const input = 'w-full rounded border p-2';

export function ClientForm({
  action,
  initial,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial: Client | null;
}) {
  const [state, formAction, pending] = useActionState(action, { errors: [] });
  // Controlled: React 19 resets uncontrolled fields after each action,
  // which would wipe typed text when a save returns errors.
  const [v, setV] = useState(() => ({
    name: initial?.name ?? '',
    category: initial?.category ?? '',
    subCategory: initial?.subCategory ?? '',
    location: initial?.location ?? '',
    aiNotes: initial?.aiNotes ?? '',
    buttons: initial?.buttons ?? [],
    theme: initial?.theme ?? DEFAULT_THEME,
    plan: initial?.plan ?? DEFAULT_PLAN,
    active: initial?.active ?? true,
  }));
  const [logoError, setLogoError] = useState('');
  const [logoSrc, setLogoSrc] = useState(
    initial?.logo &&
      `data:${initial.logo.contentType};base64,${initial.logo.base64}`,
  );

  const googleUrl = googleUrlOf(v.buttons);

  const setButton = (
    i: number,
    patch: Partial<{ label: string; url: string }>,
  ) =>
    setV((s) => ({
      ...s,
      buttons: s.buttons.map((b, j) => (j === i ? { ...b, ...patch } : b)),
    }));
  const move = (i: number, d: number) =>
    setV((s) => {
      const buttons = [...s.buttons];
      [buttons[i], buttons[i + d]] = [buttons[i + d], buttons[i]];
      return { ...s, buttons };
    });

  return (
    <form
      onSubmit={(e) => {
        // Not action={...}: React would form.reset() after a rejected save,
        // reverting the uncontrolled checkboxes and the logo file.
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
      className="mx-auto flex w-full max-w-xl flex-col gap-4 p-4"
    >
      {(state.errors.length > 0 || logoError) && (
        <ul
          role="alert"
          className="list-disc rounded border border-red-500 p-3 pl-6 text-red-700"
        >
          {[...state.errors, ...(logoError ? [logoError] : [])].map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
      )}

      <label className="flex flex-col gap-1">
        Name
        <input
          name="name"
          required
          maxLength={100}
          value={v.name}
          onChange={(e) => setV({ ...v, name: e.target.value })}
          className={input}
        />
      </label>

      <label className="flex flex-col gap-1">
        Category
        <select
          name="category"
          required
          value={v.category}
          onChange={(e) => setV({ ...v, category: e.target.value })}
          className={input}
        >
          <option value="">Pick a category</option>
          {CATEGORY_GROUPS.map((g) => (
            <optgroup key={g.label} label={g.label}>
              {g.options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </optgroup>
          ))}
          <option>Other</option>
        </select>
      </label>

      <label className="flex flex-col gap-1">
        Sub category
        <input
          name="subCategory"
          maxLength={60}
          placeholder="e.g. Turkish supermarket"
          value={v.subCategory}
          onChange={(e) => setV({ ...v, subCategory: e.target.value })}
          className={input}
        />
      </label>

      <label className="flex flex-col gap-1">
        Location
        <input
          name="location"
          maxLength={100}
          placeholder="e.g. Berlin-Kreuzberg"
          value={v.location}
          onChange={(e) => setV({ ...v, location: e.target.value })}
          className={input}
        />
      </label>

      <label className="flex flex-col gap-1">
        Notes for AI
        <textarea
          name="aiNotes"
          maxLength={1000}
          placeholder="Specialties, what customers like, anything the AI should know"
          value={v.aiNotes}
          onChange={(e) => setV({ ...v, aiNotes: e.target.value })}
          className={input}
        />
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend>Buttons</legend>
        {v.buttons.map((b, i) => (
          <div key={i} className="flex flex-col gap-1 rounded border p-2">
            <input
              name="buttonLabel"
              aria-label="Button label"
              placeholder="Label"
              maxLength={40}
              value={b.label}
              onChange={(e) => setButton(i, { label: e.target.value })}
              className={input}
            />
            <input
              name="buttonUrl"
              type="url"
              pattern="https?://.*"
              title="Button links must start with http:// or https://"
              aria-label="Button link"
              placeholder="https://…"
              value={b.url}
              onChange={(e) => setButton(i, { url: e.target.value })}
              className={input}
            />
            <div className="flex gap-2">
              <button
                type="button"
                disabled={i === 0}
                onClick={() => move(i, -1)}
              >
                Up
              </button>
              <button
                type="button"
                disabled={i === v.buttons.length - 1}
                onClick={() => move(i, 1)}
              >
                Down
              </button>
              <button
                type="button"
                onClick={() =>
                  setV((s) => ({
                    ...s,
                    buttons: s.buttons.filter((_, j) => j !== i),
                  }))
                }
              >
                Remove
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          className="self-start underline"
          onClick={() =>
            setV((s) => ({
              ...s,
              buttons: [...s.buttons, { label: '', url: '' }],
            }))
          }
        >
          Add button
        </button>
      </fieldset>

      <div className="flex flex-col gap-2">
        {initial?.logo && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`data:${initial.logo.contentType};base64,${initial.logo.base64}`}
              alt="Current logo"
              className="max-h-24 w-auto self-start"
            />
            <label className="flex items-center gap-2">
              <input type="checkbox" name="removeLogo" /> Remove logo
            </label>
          </>
        )}
        <label className="flex flex-col gap-1">
          Logo (PNG, JPEG or WebP, up to 600 KB)
          <input
            type="file"
            name="logo"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f && f.size > MAX_LOGO) {
                setLogoError('Logo must be 600 KB or smaller');
                e.target.value = '';
              } else {
                setLogoError('');
                if (f) setLogoSrc(URL.createObjectURL(f));
              }
            }}
          />
        </label>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend>Plan</legend>
        {PLANS.map((p) => (
          <label key={p.value} className="flex items-start gap-2">
            <input
              type="radio"
              name="plan"
              value={p.value}
              checked={v.plan === p.value}
              onChange={() => setV({ ...v, plan: p.value })}
              className="mt-1.5"
            />
            <span>
              {p.label}
              <span className="block text-sm text-gray-500">{p.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <label className="flex flex-col gap-1">
        Theme
        <select
          name="theme"
          value={v.theme}
          onChange={(e) => setV({ ...v, theme: e.target.value })}
          className={input}
        >
          {THEMES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </label>

      {v.plan === 'google' && (
        <p className="rounded border p-3 break-words">
          {googleUrl
            ? `No page is shown. A tap opens ${googleUrl}`
            : 'Add a button with the shop’s Google review link. A tap will open it.'}
        </p>
      )}

      {/* Same look as the tap page; inert so nothing in it can be clicked. */}
      <div
        inert
        hidden={v.plan === 'google'}
        lang="de"
        data-theme-preview={v.theme}
        className="mx-auto flex w-full max-w-sm flex-col items-center gap-6 rounded-2xl border border-(--line) bg-background px-4 py-8 text-center text-foreground"
      >
        {logoSrc && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoSrc}
            alt=""
            className="max-h-40 w-auto rounded-2xl border border-(--line) bg-white p-3 shadow-sm"
          />
        )}
        <p className="w-full text-2xl font-bold break-words">
          {v.name || 'Name'}
        </p>
        {v.plan === 'reviews' && (
          <Reviews
            code=""
            reviews={[
              {
                id: 'preview',
                text:
                  initial?.reviews[0]?.text ??
                  'Sehr freundlicher Service, wir kommen gerne wieder!',
              },
            ]}
            backupReviews={[]}
          />
        )}
        <div className="flex w-full flex-col gap-3">
          {/* Half-typed links would crash LinkButton. */}
          {v.buttons
            .filter((b) => b.label && URL.canParse(b.url))
            .map((b, i) => (
              <LinkButton key={i} {...b} />
            ))}
        </div>
      </div>

      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          name="active"
          checked={v.active}
          onChange={(e) => setV({ ...v, active: e.target.checked })}
        />
        Active
      </label>

      <button
        type="submit"
        disabled={pending}
        className="rounded bg-primary p-2 text-white disabled:opacity-50"
      >
        {pending ? 'Saving…' : 'Save'}
      </button>
    </form>
  );
}
