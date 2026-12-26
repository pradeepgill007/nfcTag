import Link from 'next/link';
import { requireAdmin } from '@/lib/admin-auth';
import { listClients, tagUrl } from '@/lib/clients';
import { PLANS } from '@/lib/plans';
import { TagLink } from './tag-link';

export default async function AdminPage() {
  await requireAdmin();
  const clients = await listClients();
  return (
    <main className="mx-auto w-full max-w-3xl p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Clients</h1>
        <Link href="/pradeepadmingill/new" className="underline">
          New client
        </Link>
      </div>
      <ul className="flex flex-col gap-3">
        {clients.map((c) => (
          <li key={c.code} className="flex flex-col gap-1 rounded border p-3">
            <div className="break-words">
              <strong>{c.name}</strong>
              {c.category && ` · ${c.category}`}
              {c.category && c.subCategory && ` › ${c.subCategory}`} · {c.code}{' '}
              · {c.active ? 'Active' : 'Off'}
            </div>
            <div>{PLANS.find((p) => p.value === c.plan)?.label}</div>
            {c.plan === 'reviews' && (
              <div className={c.unusedCount < 3 ? 'text-red-700' : undefined}>
                {c.unusedCount < 3
                  ? `Only ${c.unusedCount} unused, write more`
                  : `${c.unusedCount} unused`}
              </div>
            )}
            <TagLink url={tagUrl(c.code)} />
            <div className="flex gap-4">
              <a href={`/t/${c.code}`} rel="noreferrer" className="underline">
                Open page
              </a>
              <Link href={`/pradeepadmingill/${c.code}`} className="underline">
                Edit
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
