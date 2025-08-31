// src/lib/recordings.ts
// Tiny client helpers for your /api/recordings endpoint

export type RecordingItem = {
  url: string;
  pathname: string;
  size: number;
  uploadedAt: string | null; // ISO string from the API
  title: string;
};

export async function uploadRecording(file: File, title = 'Recording') {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('title', title);

  const res = await fetch('/api/recordings', { method: 'POST', body: fd });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Upload failed');

  return data as {
    url: string;
    pathname: string;
    uploadedAt: number;
    title: string;
    size: number;
  };
}

export async function listRecordings() {
  const res = await fetch('/api/recordings', { cache: 'no-store' });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'List failed');
  return data as { items: RecordingItem[] };
}

export async function deleteRecording(pathname: string) {
  const res = await fetch('/api/recordings', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pathname }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Delete failed');
  return data as { ok: true };
}
