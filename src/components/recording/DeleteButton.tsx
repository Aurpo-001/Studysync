'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { deleteRecording } from '@/lib/recordings';

export default function DeleteButton({ pathname }: { pathname: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onDelete() {
    if (!confirm('Delete this recording?')) return;
    setLoading(true);
    try {
      await deleteRecording(pathname);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={onDelete}
      disabled={loading}
      className="text-sm text-red-400 hover:text-red-300 disabled:opacity-50"
      title={pathname}
    >
      {loading ? 'Deleting…' : 'Delete'}
    </button>
  );
}
