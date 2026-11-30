import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { RoomStatus } from '@prisma/client';
import { getServerSession } from 'next-auth/next';
import { authOptions, getErrorMessage, getSessionUser } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const user = getSessionUser(session);
    if (!session || user?.type !== 'staff') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rooms = await prisma.room.findMany({
      include: { roomType: true },
      orderBy: { roomNum: 'asc' },
    });

    const staffList = await prisma.staff.findMany({
      select: { id: true, fullName: true, role: true },
    });

    return NextResponse.json({ rooms, staffList });
  } catch (error: unknown) {
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const user = getSessionUser(session);
    if (!session || user?.type !== 'staff' || user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { roomId, staffId, taskType } = await req.json();

    if (!roomId || !staffId || !taskType) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    const activeRes = await prisma.reservation.findFirst({
      where: { roomId, status: 'CONFIRMED' },
      orderBy: { checkIn: 'desc' },
    });

    let finalReservationId = activeRes?.id;
    if (!finalReservationId) {
      const roomRes = await prisma.reservation.findFirst({ where: { roomId } });
      finalReservationId = roomRes?.id;
    }
    if (!finalReservationId) {
      const anyRes = await prisma.reservation.findFirst();
      finalReservationId = anyRes?.id;
    }

    if (!finalReservationId) {
      return NextResponse.json(
        {
          error:
            'No reservations exist in the database. Housekeeping requires at least one reservation record to bind to.',
        },
        { status: 400 }
      );
    }

    const assignment = await prisma.roomAssignment.create({
      data: {
        roomId,
        staffId,
        taskType,
        status: 'PENDING',
        reservationId: finalReservationId,
      },
    });

    let nextStatus: RoomStatus | null = null;
    if (taskType === 'Repair') {
      nextStatus = RoomStatus.MAINTENANCE;
    } else if (taskType === 'Turnover Cleaning' || taskType === 'Deep Sweep') {
      nextStatus = RoomStatus.DIRTY;
    }

    if (nextStatus) {
      await prisma.room.update({
        where: { id: roomId },
        data: { status: nextStatus },
      });
    }

    return NextResponse.json({ message: 'Housekeeping task assigned successfully', assignment });
  } catch (error: unknown) {
    console.error('Assign task error:', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const user = getSessionUser(session);
    if (!session || user?.type !== 'staff') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { assignmentId } = await req.json();

    if (!assignmentId) {
      return NextResponse.json({ error: 'Missing assignmentId' }, { status: 400 });
    }

    const assignment = await prisma.roomAssignment.findUnique({
      where: { id: assignmentId },
    });

    if (!assignment) {
      return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
    }

    await prisma.roomAssignment.update({
      where: { id: assignmentId },
      data: { status: 'COMPLETED' },
    });

    await prisma.room.update({
      where: { id: assignment.roomId },
      data: { status: 'AVAILABLE' },
    });

    return NextResponse.json({ message: 'Task completed. Room released to AVAILABLE.' });
  } catch (error: unknown) {
    console.error('Complete task error:', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
