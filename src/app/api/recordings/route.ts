// src/app/api/recordings/route.ts
import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { put, list, del } from '@vercel/blob';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const form = await req.formData();
  const file = form.get('file') as File | null;
  const title = (form.get('title') as string) || 'untitled';
  if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 });

  const ext = (file.name?.split('.').pop() || 'webm').toLowerCase();
  const safeTitle = title.replace(/[^\w\-]+/g, '_').slice(0, 50);
  const pathname = `recordings/${userId}/${Date.now()}-${safeTitle}.${ext}`;

  const { url } = await put(pathname, file, {
    access: 'public',
    token: process.env.BLOB_READ_WRITE_TOKEN,
    addRandomSuffix: false,
  });

  return NextResponse.json({
    url,
    pathname,
    title,
    size: file.size,
    uploadedAt: Date.now(),
  });
}

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const prefix = `recordings/${userId}/`;
  const blobs = await list({ prefix, token: process.env.BLOB_READ_WRITE_TOKEN });

  // uploadedAt is a Date -> convert to number for sorting
  const toMs = (d?: Date) => (d ? d.getTime() : 0);

  const items = blobs.blobs
    .sort((a, b) => toMs(b.uploadedAt) - toMs(a.uploadedAt))
    .map(b => ({
      url: b.url,
      pathname: b.pathname,
      size: b.size ?? 0,
      uploadedAt: b.uploadedAt?.toISOString?.() ?? null,
      title: b.pathname.split('/').pop()?.replace(/\.\w+$/, '') ?? 'Recording',
    }));

  return NextResponse.json({ items });
}

export async function DELETE(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { pathname } = await req.json().catch(() => ({} as any));
  if (!pathname || typeof pathname !== 'string') {
    return NextResponse.json({ error: 'Missing pathname' }, { status: 400 });
  }

  const expectedPrefix = `recordings/${userId}/`;
  if (!pathname.startsWith(expectedPrefix)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  await del(pathname, { token: process.env.BLOB_READ_WRITE_TOKEN });
  return NextResponse.json({ ok: true });
}
