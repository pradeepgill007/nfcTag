import Link from 'next/link';
import { listClients, tagUrl } from '@/lib/clients';
import { TagLink } from './tag-link';

export default async function AdminPage() {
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
              <strong>{c.name}</strong> · {c.code} ·{' '}
              {c.active ? 'Active' : 'Off'}
            </div>
            <TagLink url={tagUrl(c.code)} />
            <div className="flex gap-4">
              <a
                href={`/t/${c.code}`}
                rel="noreferrer"
                className="underline"
              >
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
