import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/admin-auth';
import { CODE, getClientForAdmin, tagUrl } from '@/lib/clients';
import { ClientForm } from '../client-form';
import { ReviewsPanel } from '../reviews-panel';
import { TagLink } from '../tag-link';
import { saveClient } from '../actions';

export default async function EditClientPage({
  params,
}: PageProps<'/pradeepadmingill/[code]'>) {
  await requireAdmin();
  const { code } = await params;
  if (!CODE.test(code)) notFound();
  const client = await getClientForAdmin(code);
  if (!client) notFound();
  return (
    <>
      <div className="mx-auto w-full max-w-xl px-4 pt-4">
        <TagLink url={tagUrl(client.code)} />
      </div>
      <ClientForm action={saveClient.bind(null, code)} initial={client} />
      {client.plan === 'reviews' && (
        <ReviewsPanel code={code} reviews={client.reviews} />
      )}
    </>
  );
}
