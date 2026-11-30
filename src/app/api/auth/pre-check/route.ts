import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import bcrypt from 'bcryptjs';

export async function POST(req: Request) {
  try {
    const { email, password, roleType } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Missing required parameters (email, password).' },
        { status: 400 }
      );
    }

    const cleanEmail = String(email).trim().toLowerCase();

    const checkStaff = async () => {
      const staff = await prisma.staff.findFirst({
        where: { email: { equals: cleanEmail, mode: 'insensitive' } },
      });
      if (!staff || !staff.password || !bcrypt.compareSync(password, staff.password)) {
        return { matched: false as const };
      }
      return { matched: true as const, email: staff.email };
    };

    const checkGuest = async () => {
      const guest = await prisma.guest.findFirst({
        where: { email: { equals: cleanEmail, mode: 'insensitive' } },
      });
      if (!guest) return { matched: false as const, googleOnly: false };
      if (!guest.password) return { matched: false as const, googleOnly: true };
      if (!bcrypt.compareSync(password, guest.password)) {
        return { matched: false as const, googleOnly: false };
      }
      return { matched: true as const, isVerified: guest.isVerified, email: guest.email };
    };

    if (roleType === 'STAFF') {
      const staffRes = await checkStaff();
      if (staffRes.matched) {
        return NextResponse.json({
          success: true,
          detectedRoleType: 'STAFF',
          normalizedEmail: staffRes.email,
        });
      }

      // Allow seamless sign-in if the user accidentally kept the Staff tab selected for a valid Guest
      const guestRes = await checkGuest();
      if (guestRes.matched) {
        if (!guestRes.isVerified) {
          return NextResponse.json(
            { error: 'EmailNotVerified', email: guestRes.email },
            { status: 403 }
          );
        }
        return NextResponse.json({
          success: true,
          detectedRoleType: 'GUEST',
          normalizedEmail: guestRes.email,
        });
      }
      if (guestRes.googleOnly) {
        return NextResponse.json(
          { error: 'This account uses Google Sign-In. Please click "Continue with Google".' },
          { status: 400 }
        );
      }

      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
    } else {
      const guestRes = await checkGuest();
      if (guestRes.matched) {
        if (!guestRes.isVerified) {
          return NextResponse.json(
            { error: 'EmailNotVerified', email: guestRes.email },
            { status: 403 }
          );
        }
        return NextResponse.json({
          success: true,
          detectedRoleType: 'GUEST',
          normalizedEmail: guestRes.email,
        });
      }
      if (guestRes.googleOnly) {
        return NextResponse.json(
          { error: 'This account uses Google Sign-In. Please click "Continue with Google".' },
          { status: 400 }
        );
      }

      // Allow seamless sign-in if Staff/Admin entered valid credentials on the default Guest tab
      const staffRes = await checkStaff();
      if (staffRes.matched) {
        return NextResponse.json({
          success: true,
          detectedRoleType: 'STAFF',
          normalizedEmail: staffRes.email,
        });
      }

      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
    }
  } catch (error: unknown) {
    console.error('Pre-check authentication error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
