import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getErrorMessage } from '@/lib/auth';

export async function GET() {
  try {
    const roomTypes = await prisma.roomType.findMany();
    const services = await prisma.service.findMany();
    return NextResponse.json({ roomTypes, services }, {
      headers: {
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch (error: unknown) {
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
