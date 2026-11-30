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
    if (!session || user?.type !== 'staff' || !user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const staffId = user.id;

    const [assignments, staffProfile] = await Promise.all([
      prisma.roomAssignment.findMany({
        where: { staffId },
        include: {
          room: {
            include: {
              roomType: true,
              resort: true,
            },
          },
          reservation: {
            include: { guest: true },
          },
        },
        orderBy: { id: 'desc' },
      }),
      prisma.staff.findUnique({
        where: { id: staffId },
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          shift: true,
          department: {
            select: { name: true, managerName: true },
          },
        },
      }),
    ]);

    return NextResponse.json({ assignments, staffProfile });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load staff dashboard.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
