export interface CarbonResult {
  distanceKm: number;
  gCO2: number;
  savedVsCar: number;
  isZero: boolean;
  // message: string;
}

const EMISSION_FACTORS: Record<string, number> = {
  CAR:   171,
  BIKE:    0,
  WALK:    0,
  TRAIN:  41,
};

function haversineKm(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function calculateCarbon(
  transportMode: string,
  costSharingEnabled: boolean,
  memberCount: number,
  departureLat: number,
  departureLng: number,
  destLat: number,
  destLng: number,
): CarbonResult {
  const distanceKm = haversineKm(departureLat, departureLng, destLat, destLng);

  let factor: number;
  if (transportMode === 'CAR' && costSharingEnabled) {
    factor = 171 / Math.max(memberCount, 1);
  } else {
    factor = EMISSION_FACTORS[transportMode.toUpperCase()] ?? 171;
  }

  const gCO2 = Math.round(distanceKm * factor);
  const carCO2 = Math.round(distanceKm * 171);
  const savedVsCar = carCO2 - gCO2;
  const isZero = gCO2 === 0;


  return { distanceKm, gCO2, savedVsCar, isZero };
}
