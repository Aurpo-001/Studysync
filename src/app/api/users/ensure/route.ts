import { NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { getDb } from '@/lib/mongodb';

export async function POST() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ ok: false }, { status: 401 });

  const user = await currentUser();
  const db = await getDb();
  await db.collection('users').updateOne(
    { userId },
    {
      $setOnInsert: {
        userId,
        email: user?.emailAddresses?.[0]?.emailAddress || null,
        name: user?.fullName || null,
        createdAt: new Date()
      }
    },
    { upsert: true }
  );

  return NextResponse.json({ ok: true });
}
