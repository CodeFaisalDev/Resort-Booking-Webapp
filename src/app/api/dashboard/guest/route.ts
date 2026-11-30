import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

interface SessionUser {
  id?: string;
  type?: string;
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as SessionUser | undefined;
    if (!session || user?.type !== 'guest' || !user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const guestId = user.id;

    const [reservations, favorites, guest] = await Promise.all([
      prisma.reservation.findMany({
        where: { guestId },
        include: {
          room: {
            include: {
              roomType: true,
              resort: true,
            },
          },
          payments: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.favorite.findMany({
        where: { guestId },
        include: {
          resort: {
            include: {
              rooms: {
                include: { roomType: true },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.guest.findUnique({
        where: { id: guestId },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          nationality: true,
          idProofNum: true,
          isVerified: true,
        },
      }),
    ]);

    return NextResponse.json({ reservations, favorites, guest });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load guest dashboard.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
