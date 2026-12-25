import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { cacheLife, cacheTag } from 'next/cache';
import { Suspense } from 'react';
import { CODE, getPublicClient, listClients } from '@/lib/clients';
import { DEFAULT_THEME } from '@/lib/themes';
import { googleUrlOf, LinkButton } from './link-button';
import { Reviews } from './reviews';

// Build fails if this page reads per-request or uncached data; unbuilt codes
// are rendered once on first request and stored.
export const ensureStatic = 'navigation';

async function getClient(code: string) {
  'use cache';
  cacheTag(`client-${code}`);
  cacheLife('max');
  return getPublicClient(code);
}

export async function generateStaticParams() {
  const active = (await listClients()).filter((c) => c.active);
  // Cache Components rejects an empty list; the placeholder fails CODE.
  if (active.length === 0) return [{ code: '__placeholder__' }];
  return active.map((c) => ({ code: c.code }));
}

export async function generateMetadata({
  params,
}: PageProps<'/t/[code]'>): Promise<Metadata> {
  const { code } = await params;
  if (!CODE.test(code)) notFound();
  const client = await getClient(code);
  if (!client) notFound();
  return { title: client.name };
}

export default function TapPage({ params }: PageProps<'/t/[code]'>) {
  return (
    <main
      lang="de"
      data-theme={DEFAULT_THEME}
      className="flex w-full flex-col items-center gap-6 px-4 py-8 text-center"
    >
      <Suspense fallback={<TapSkeleton />}>
        <TapContent params={params} />
      </Suspense>
    </main>
  );
}

function TapSkeleton() {
  return (
    <div className="flex w-full animate-pulse flex-col items-center gap-6">
      <div className="h-8 w-2/3 rounded bg-(--line)" />
      <div className="h-4 w-full rounded bg-(--line)" />
      <div className="h-24 w-full rounded-lg bg-(--line)" />
      <div className="h-14 w-full rounded-xl bg-(--line)" />
    </div>
  );
}

async function TapContent({ params }: Pick<PageProps<'/t/[code]'>, 'params'>) {
  const { code } = await params;
  if (!CODE.test(code)) notFound();
  const client = await getClient(code);
  if (!client) notFound();
  const googleUrl = googleUrlOf(client.buttons);
  // Stored like the page itself, so this tap doesn't wait for the backend
  // either. Not permanentRedirect: phones remember those, and plans change.
  if (client.plan === 'google' && googleUrl) redirect(googleUrl);

  return (
    <div data-theme={client.theme} className="contents">
      {client.logo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`data:${client.logo.contentType};base64,${client.logo.base64}`}
          alt={client.name}
          className="max-h-40 w-auto rounded-2xl border border-(--line) bg-white p-3 shadow-sm"
        />
      )}
      <h1 className="w-full text-2xl font-bold whitespace-pre-line break-words">
        {client.name}
      </h1>
      {(client.reviews.length > 0 || client.backupReviews.length > 0) && (
        <section className="flex w-full flex-col gap-3">
          <Reviews
            code={code}
            reviews={client.reviews}
            backupReviews={client.backupReviews}
            googleUrl={googleUrl}
          />
        </section>
      )}
      {client.buttons.length > 0 && (
        <nav className="flex w-full flex-col gap-3">
          {client.buttons.map((b, i) => (
            <LinkButton key={i} {...b} />
          ))}
        </nav>
      )}
    </div>
  );
}
