'use client';

import { useState } from 'react';
import { copyText } from '@/lib/copy';

export function TagLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!(await copyText(url))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <span className="inline-flex items-center gap-2">
      <code className="break-all text-sm">{url}</code>
      <button
        type="button"
        onClick={copy}
        className="rounded border px-2 py-1 text-sm"
      >
        {copied ? 'Copied!' : 'Copy'}
      </button>
    </span>
  );
}
