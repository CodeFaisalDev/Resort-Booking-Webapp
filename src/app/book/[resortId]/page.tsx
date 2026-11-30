import React from 'react';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import ResortDetailsClient from '@/components/ResortDetailsClient';

export default async function ResortDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ resortId: string }>;
  searchParams: Promise<{
    roomType?: string;
    checkIn?: string;
    checkOut?: string;
    guests?: string;
  }>;
}) {
  const { resortId } = await params;
  const query = await searchParams;

  const resort = await prisma.resort.findUnique({
    where: { id: resortId },
    include: {
      rooms: {
        include: {
          roomType: true,
        },
      },
    },
  });

  if (!resort) {
    notFound();
  }

  const services = await prisma.service.findMany();

  const serializedResort = {
    ...resort,
    rooms: resort.rooms.map((room) => ({
      ...room,
      roomType: {
        ...room.roomType,
        basePrice: room.roomType.basePrice.toString(),
      },
    })),
  };

  const serializedServices = services.map((s) => ({
    ...s,
    price: s.price.toString(),
  }));

  return (
    <ResortDetailsClient
      resort={serializedResort}
      services={serializedServices}
      initialRoomTypeId={query?.roomType}
      initialCheckIn={query?.checkIn}
      initialCheckOut={query?.checkOut}
      initialGuests={query?.guests}
    />
  );
}
