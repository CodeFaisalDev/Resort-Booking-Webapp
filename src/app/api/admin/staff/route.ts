import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { getServerSession } from 'next-auth/next';
import { authOptions, getErrorMessage, getSessionUser } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const user = getSessionUser(session);
    if (!session || user?.type !== 'staff' || user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const staffList = await prisma.staff.findMany({
      include: { department: true },
      orderBy: { fullName: 'asc' },
    });

    return NextResponse.json(staffList);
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

    const { fullName, email, password, role, shift, departmentId } = await req.json();
    if (!fullName || !email || !password || !role || !shift || !departmentId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const existingStaff = await prisma.staff.findUnique({ where: { email } });
    if (existingStaff) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newStaff = await prisma.staff.create({
      data: {
        fullName,
        email,
        password: hashedPassword,
        role,
        shift,
        departmentId,
      },
    });

    return NextResponse.json(newStaff);
  } catch (error: unknown) {
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const user = getSessionUser(session);
    if (!session || user?.type !== 'staff' || user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Missing staff ID' }, { status: 400 });
    }

    await prisma.staff.delete({ where: { id } });

    return NextResponse.json({ message: 'Staff deleted successfully' });
  } catch (error: unknown) {
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
