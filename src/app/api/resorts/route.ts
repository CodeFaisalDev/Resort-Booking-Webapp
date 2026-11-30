import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { cache } from '@/lib/cache';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { Prisma } from '@prisma/client';

interface SessionUser {
  type?: string;
  role?: string;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '6', 10) || 6));
  const query = (searchParams.get('query') || '').trim();
  const type = (searchParams.get('type') || 'all').trim();

  const offset = (page - 1) * limit;

  const andClauses: Prisma.ResortWhereInput[] = [];

  if (query) {
    andClauses.push({
      OR: [
        { name: { contains: query, mode: 'insensitive' } },
        { location: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
      ],
    });
  }

  if (type !== 'all') {
    let keywords: string[] = [];
    if (type === 'tropical') keywords = ['Bali', 'Hawaii', 'Fiji', 'Maldives', 'Tropical', 'Lagoon'];
    else if (type === 'alpine') keywords = ['Alps', 'Aspen', 'Swiss', 'Mountain', 'Chalet'];
    else if (type === 'coastal') keywords = ['Amalfi', 'Santorini', 'Bahamas', 'Coastal', 'Cliff'];
    else if (type === 'forest') keywords = ['Kyoto', 'Forest', 'Eco', 'Jungle', 'Wood'];

    if (keywords.length > 0) {
      andClauses.push({
        OR: keywords.flatMap((kw) => [
          { name: { contains: kw, mode: 'insensitive' } },
          { location: { contains: kw, mode: 'insensitive' } },
        ]),
      });
    }
  }

  const filter: Prisma.ResortWhereInput =
    andClauses.length > 0 ? { AND: andClauses } : {};

  const cacheKey = `resorts:${page}:${limit}:${query}:${type}`;

  try {
    const result = await cache.getOrSet(
      cacheKey,
      async () => {
        const [resorts, total] = await Promise.all([
          prisma.resort.findMany({
            where: filter,
            skip: offset,
            take: limit,
            orderBy: { rating: 'desc' },
            include: {
              rooms: {
                include: {
                  roomType: true,
                },
              },
            },
          }),
          prisma.resort.count({ where: filter }),
        ]);

        const serializedResorts = resorts.map((resort) => ({
          ...resort,
          latitude: Number(resort.latitude),
          longitude: Number(resort.longitude),
          rooms: resort.rooms.map((room) => ({
            ...room,
            roomType: {
              ...room.roomType,
              basePrice: Number(room.roomType.basePrice),
            },
          })),
        }));

        return {
          resorts: serializedResorts,
          total,
          page,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        };
      },
      120
    );

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    });
  } catch (error) {
    console.error('Error fetching resorts:', error);
    return NextResponse.json({ error: 'Failed to load resorts.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as SessionUser | undefined;
    if (!session || user?.type !== 'staff' || user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized access.' }, { status: 401 });
    }

    const { name, description, location, latitude, longitude, images, rating } = await req.json();

    if (!name || !description || !location || latitude === undefined || longitude === undefined) {
      return NextResponse.json(
        { error: 'Missing required parameters (name, description, location, latitude, longitude).' },
        { status: 400 }
      );
    }

    const newResort = await prisma.resort.create({
      data: {
        name,
        description,
        location,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        images: Array.isArray(images) ? images : [],
        rating: rating !== undefined ? parseFloat(rating) : 5.0,
      },
    });

    cache.invalidatePrefix('resorts');

    return NextResponse.json({
      message: 'Resort registered successfully.',
      resort: newResort,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    console.error('Create Resort API Error:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
