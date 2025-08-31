import { NextResponse } from 'next/server';
import { getDb, getBucket } from '@/lib/mongodb';
import { auth } from '@clerk/nextjs/server';

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const formData = await req.formData();
  const file = formData.get('file');
  if (!file || typeof file === 'string') {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }

  const ab = await (file as File).arrayBuffer();
  const buffer = Buffer.from(ab);
  const filename = (file as File).name || `note-${Date.now()}`;
  const contentType = (file as File).type || 'application/octet-stream';
  const size = buffer.length;

  const bucket = await getBucket();
  const uploadStream = bucket.openUploadStream(filename, {
    contentType,
    metadata: { userId, kind: 'note' }
  });
  uploadStream.end(buffer);
  const fileId: string = await new Promise((resolve, reject) => {
    uploadStream.on('finish', () => resolve(uploadStream.id.toString()));
    uploadStream.on('error', reject);
  });

  const db = await getDb();
  await db.collection('notes').insertOne({
    userId, fileId, filename, contentType, size,
    createdAt: new Date(), updatedAt: new Date()
  });

  return NextResponse.json({ success: true, fileId, url: `/api/uploads/${fileId}` });
}
