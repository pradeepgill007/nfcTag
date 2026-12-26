import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { unstable_cache } from 'next/cache';
import { CODE, getPublicClient, listClients } from '@/lib/clients';
import { DEFAULT_THEME } from '@/lib/themes';
import { googleUrlOf, LinkButton } from './link-button';
import { Reviews } from './reviews';

// Build fails if this page reads per-request data; unbuilt codes are rendered
// once on first request and stored until their tag is revalidated.
// unstable_cache, not 'use cache': OpenNext on Cloudflare doesn't fully support
// Cache Components, and new shops' pages failed there with a 500.
export const dynamic = 'error';
export const revalidate = false;

const getClient = (code: string) =>
  unstable_cache(() => getPublicClient(code), ['client', code], {
    tags: [`client-${code}`],
    revalidate: false,
  })();

export async function generateStaticParams() {
  const active = (await listClients()).filter((c) => c.active);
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
      <TapContent params={params} />
    </main>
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
