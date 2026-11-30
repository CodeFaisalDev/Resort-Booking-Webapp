import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { cache } from '@/lib/cache';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

interface SessionUser {
  type?: string;
  role?: string;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    const resort = await prisma.resort.findUnique({
      where: { id },
      include: {
        rooms: {
          include: {
            roomType: true,
          },
        },
        reviews: {
          include: {
            guest: {
              select: {
                fullName: true,
                nationality: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!resort) {
      return NextResponse.json({ error: 'Resort not found.' }, { status: 404 });
    }

    const services = await prisma.service.findMany();

    const serializedResort = {
      ...resort,
      rooms: resort.rooms.map((room) => ({
        ...room,
        roomType: {
          ...room.roomType,
          basePrice: Number(room.roomType.basePrice),
        },
      })),
      reviews: resort.reviews.map((rev) => ({
        id: rev.id,
        rating: rev.rating,
        title: rev.title,
        comment: rev.comment,
        createdAt: rev.createdAt,
        guestName: rev.guest.fullName,
        guestNationality: rev.guest.nationality,
      })),
    };

    const serializedServices = services.map((s) => ({
      ...s,
      price: Number(s.price),
    }));

    return NextResponse.json({
      resort: serializedResort,
      services: serializedServices,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch resort details.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as SessionUser | undefined;
    if (!session || user?.type !== 'staff' || user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized access.' }, { status: 401 });
    }

    const { id } = await params;
    const { name, description, location, latitude, longitude, images, rating } = await req.json();

    if (!name || !description || !location) {
      return NextResponse.json(
        { error: 'Name, description, and location are required.' },
        { status: 400 }
      );
    }

    const updated = await prisma.resort.update({
      where: { id },
      data: {
        name: String(name).trim(),
        description: String(description).trim(),
        location: String(location).trim(),
        latitude: latitude !== undefined ? parseFloat(latitude) || 0 : undefined,
        longitude: longitude !== undefined ? parseFloat(longitude) || 0 : undefined,
        images: Array.isArray(images) ? images : undefined,
        rating: rating !== undefined ? parseFloat(rating) || 5.0 : undefined,
      },
    });

    cache.invalidatePrefix('resorts');

    return NextResponse.json({
      message: 'Resort updated successfully.',
      resort: updated,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update resort.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as SessionUser | undefined;
    if (!session || user?.type !== 'staff' || user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized access.' }, { status: 401 });
    }

    const { id } = await params;

    await prisma.resort.delete({
      where: { id },
    });

    cache.invalidatePrefix('resorts');

    return NextResponse.json({ message: 'Resort deleted successfully.' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete resort.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
