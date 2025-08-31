import { NextRequest, NextResponse } from 'next/server';
import { getDb, getBucket } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const _id = new ObjectId(params.id);
    const db = await getDb();
    const file = await db.collection('uploads.files').findOne({ _id });
    if (!file) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const bucket = await getBucket();
    const stream = bucket.openDownloadStream(_id);

    const headers = new Headers();
    headers.set('Content-Type', file.contentType || 'application/octet-stream');
    headers.set('Accept-Ranges', 'bytes');

    // @ts-ignore
    return new NextResponse(stream as any, { headers });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Failed to stream file' }, { status: 500 });
  }
}
