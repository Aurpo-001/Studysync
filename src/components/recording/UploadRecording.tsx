'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { uploadRecording } from '@/lib/recordings';

export default function UploadRecording() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [isUploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;

    setError(null);
    setUploading(true);
    try {
      await Promise.all(
        files.map((file) =>
          uploadRecording(
            file,
            title.trim() || file.name.replace(/\.\w+$/, '') || 'Recording'
          )
        )
      );
      router.refresh(); // refresh server data on the page
    } catch (err: any) {
      setError(err?.message ?? 'Upload failed');
    } finally {
      setUploading(false);
      e.currentTarget.value = ''; // reset file input
    }
  }

  return (
    <div className="flex items-center gap-3">
      <input
        type="text"
        placeholder="Optional title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="px-2 py-1 rounded bg-[#1E2330] border border-gray-700 text-gray-200"
      />
      <input
        type="file"
        accept="audio/*"
        multiple
        onChange={onFilesSelected}
        disabled={isUploading}
      />
      {isUploading && <span className="text-sm text-gray-400">Uploading…</span>}
      {error && <span className="text-sm text-red-400">{error}</span>}
    </div>
  );
}
