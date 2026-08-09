import React from 'react';
import { notFound } from 'next/navigation';
import { CatalogService } from '@/lib/services/catalog.service';
import VdpClient from './VdpClient';

export const dynamic = 'force-dynamic';

export default async function VehicleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const carId = Number(id);
  if (isNaN(carId)) {
    notFound();
  }

  const car = CatalogService.getCarById(carId);
  if (!car) {
    notFound();
  }

  return <VdpClient car={car} />;
}
