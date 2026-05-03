import type { ParkingZone, ParkingSession } from '../types/parking';

const BASE = '/api';

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `API error ${res.status}`);
  return data as T;
}

export async function fetchNearbyZones(
  lat: number,
  lng: number,
  radius = 800
): Promise<ParkingZone[]> {
  const data = await apiFetch<{ zones: ParkingZone[] }>(
    `/zones/nearby?lat=${lat}&lng=${lng}&radius=${radius}`
  );
  return data.zones;
}

export async function fetchZone(zoneId: string): Promise<ParkingZone> {
  return apiFetch<ParkingZone>(`/zones/${zoneId}`);
}

export async function startSession(
  zoneId: string,
  licensePlate: string,
  durationMinutes: number
): Promise<ParkingSession> {
  return apiFetch<ParkingSession>('/sessions', {
    method: 'POST',
    body: JSON.stringify({ zoneId, licensePlate, durationMinutes }),
  });
}

export async function stopSession(sessionId: string): Promise<ParkingSession> {
  return apiFetch<ParkingSession>(`/sessions/${sessionId}/stop`, { method: 'POST' });
}

export async function extendSession(
  sessionId: string,
  additionalMinutes: number
): Promise<ParkingSession> {
  return apiFetch<ParkingSession>(`/sessions/${sessionId}/extend`, {
    method: 'POST',
    body: JSON.stringify({ additionalMinutes }),
  });
}

export async function fetchSessions(status?: string): Promise<ParkingSession[]> {
  const q = status ? `?status=${status}` : '';
  const data = await apiFetch<{ sessions: ParkingSession[] }>(`/sessions${q}`);
  return data.sessions;
}
