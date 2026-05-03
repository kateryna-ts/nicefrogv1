export interface ParkingRate {
  period: 'hour' | 'day' | '30min' | '15min';
  amount: number;
}

export interface OperatingHours {
  days: string;
  start: string;
  end: string;
}

export interface ParkingZone {
  zoneId: string;
  zoneNumber: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  spotsTotal: number;
  spotsAvailable: number;
  rates: ParkingRate[];
  timeLimit: number; // minutes
  operatingHours: OperatingHours;
  paymentRequired: boolean;
  streetSide: string;
}

export interface ParkingSession {
  sessionId: string;
  zoneId: string;
  zoneNumber: string;
  zoneName: string;
  licensePlate: string;
  vehicleClass: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  ratePerHour: number;
  estimatedCost: number;
  actualCost?: number;
  status: 'active' | 'completed' | 'expired';
  provider: string;
}

export interface MapCenter {
  lat: number;
  lng: number;
  zoom?: number;
}

export type AvailabilityLevel = 'high' | 'medium' | 'low' | 'full';

export function getAvailabilityLevel(zone: ParkingZone): AvailabilityLevel {
  if (zone.spotsAvailable === 0) return 'full';
  const ratio = zone.spotsAvailable / zone.spotsTotal;
  if (ratio > 0.5) return 'high';
  if (ratio > 0.2) return 'medium';
  return 'low';
}

export function availabilityColor(level: AvailabilityLevel): string {
  const map = {
    high: '#22c55e',
    medium: '#f59e0b',
    low: '#ef4444',
    full: '#6b7280',
  };
  return map[level];
}

export const DURATION_OPTIONS = [
  { label: '15 min', minutes: 15 },
  { label: '30 min', minutes: 30 },
  { label: '1 hr', minutes: 60 },
  { label: '2 hrs', minutes: 120 },
  { label: '4 hrs', minutes: 240 },
  { label: '8 hrs', minutes: 480 },
  { label: '12 hrs', minutes: 720 },
];
