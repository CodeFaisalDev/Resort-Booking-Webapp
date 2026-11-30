import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getServerSession } from 'next-auth/next';
import { authOptions, getErrorMessage, getSessionUser } from '@/lib/auth';

// GET /api/favorites - Fetch all favorited resort IDs for current guest
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const user = getSessionUser(session);
    const guestId = user?.id;

    if (!session || user?.type !== 'guest' || !guestId) {
      return NextResponse.json({ favoriteIds: [], favorites: [] });
    }

    const favorites = await prisma.favorite.findMany({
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
    });

    const favoriteIds = favorites.map((f) => f.resortId);
    return NextResponse.json({ favoriteIds, favorites });
  } catch (error: unknown) {
    console.error('GET /api/favorites error:', error);
    return NextResponse.json({ favoriteIds: [], favorites: [] });
  }
}

// POST /api/favorites - Toggle favorite status for a resort
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const user = getSessionUser(session);
    const guestId = user?.id;

    if (!session || user?.type !== 'guest' || !guestId) {
      return NextResponse.json(
        { error: 'Please sign in to save resorts to your favorites.', loginRequired: true },
        { status: 401 }
      );
    }

    const { resortId } = await req.json();

    if (!resortId) {
      return NextResponse.json({ error: 'Resort ID is required.' }, { status: 400 });
    }

    const existing = await prisma.favorite.findUnique({
      where: {
        guestId_resortId: {
          guestId,
          resortId,
        },
      },
    });

    let favorited = false;
    if (existing) {
      await prisma.favorite.delete({
        where: { id: existing.id },
      });
      favorited = false;
    } else {
      await prisma.favorite.create({
        data: {
          guestId,
          resortId,
        },
      });
      favorited = true;
    }

    const currentFavorites = await prisma.favorite.findMany({
      where: { guestId },
      select: { resortId: true },
    });

    const favoriteIds = currentFavorites.map((f) => f.resortId);

    return NextResponse.json({
      favorited,
      favoriteIds,
      message: favorited ? 'Added to your favorites' : 'Removed from your favorites',
    });
  } catch (error: unknown) {
    console.error('POST /api/favorites error:', error);
    return NextResponse.json(
      { error: getErrorMessage(error, 'Failed to update favorites') },
      { status: 400 }
    );
  }
}
