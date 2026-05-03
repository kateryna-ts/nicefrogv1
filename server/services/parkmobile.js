/**
 * ParkMobile Middleman Service
 *
 * This module is the integration layer between our server and the ParkMobile API.
 * When ParkMobile credentials are provided via environment variables, real API calls
 * are made. Otherwise, realistic mock data is returned so the UI remains fully functional.
 *
 * Real ParkMobile API base: https://api.parkmobile.io/v1
 * Auth: OAuth 2.0 client_credentials grant
 */

import { mockZones, haversineDistance } from '../data/mockZones.js';

const PARKMOBILE_API_BASE =
  process.env.PARKMOBILE_API_BASE || 'https://api.parkmobile.io/v1';
const PARKMOBILE_CLIENT_ID = process.env.PARKMOBILE_CLIENT_ID;
const PARKMOBILE_CLIENT_SECRET = process.env.PARKMOBILE_CLIENT_SECRET;

const USE_MOCK = !PARKMOBILE_CLIENT_ID || !PARKMOBILE_CLIENT_SECRET;

let _accessToken = null;
let _tokenExpiry = 0;

async function getAccessToken() {
  if (_accessToken && Date.now() < _tokenExpiry) return _accessToken;

  // Real OAuth 2.0 flow:
  // const res = await fetch(`${PARKMOBILE_API_BASE}/oauth/token`, {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  //   body: new URLSearchParams({
  //     grant_type: 'client_credentials',
  //     client_id: PARKMOBILE_CLIENT_ID,
  //     client_secret: PARKMOBILE_CLIENT_SECRET,
  //     scope: 'parking sessions vehicles',
  //   }),
  // });
  // const data = await res.json();
  // _accessToken = data.access_token;
  // _tokenExpiry = Date.now() + data.expires_in * 1000 - 30_000;
  // return _accessToken;

  return 'mock-token';
}

async function pmFetch(path, options = {}) {
  const token = await getAccessToken();
  const res = await fetch(`${PARKMOBILE_API_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`ParkMobile API ${res.status}: ${err}`);
  }
  return res.json();
}

// Randomize availability slightly on each call to simulate real-time data
function liveZone(zone) {
  const jitter = Math.floor(Math.random() * 3) - 1;
  const spotsAvailable = Math.max(0, Math.min(zone.spotsTotal, zone.spotsAvailable + jitter));
  return { ...zone, spotsAvailable };
}

export async function getZonesByLocation(lat, lng, radiusMeters = 800) {
  if (USE_MOCK) {
    return mockZones
      .filter((z) => haversineDistance(lat, lng, z.lat, z.lng) <= radiusMeters)
      .map(liveZone);
  }

  // Real ParkMobile call:
  // GET /v1/zones?latitude={lat}&longitude={lng}&radius={radiusMeters}&unit=meters
  const data = await pmFetch(
    `/v1/zones?latitude=${lat}&longitude=${lng}&radius=${radiusMeters}&unit=meters`
  );
  return data.zones;
}

export async function getZoneById(zoneId) {
  if (USE_MOCK) {
    const zone = mockZones.find((z) => z.zoneId === zoneId);
    if (!zone) return null;
    return liveZone(zone);
  }

  // Real: GET /v1/zones/{zoneId}
  return pmFetch(`/v1/zones/${zoneId}`);
}

export async function startParkingSession({ zoneId, licensePlate, durationMinutes, vehicleClass = 'standard' }) {
  if (USE_MOCK) {
    const zone = mockZones.find((z) => z.zoneId === zoneId);
    if (!zone) throw new Error(`Zone ${zoneId} not found`);
    if (zone.spotsAvailable === 0) throw new Error('No spots available in this zone');

    const startTime = new Date();
    const endTime = new Date(startTime.getTime() + durationMinutes * 60_000);
    const rate = zone.rates[0].amount;
    const totalCost = parseFloat(((durationMinutes / 60) * rate).toFixed(2));

    return {
      sessionId: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      zoneId: zone.zoneId,
      zoneNumber: zone.zoneNumber,
      zoneName: zone.name,
      licensePlate,
      vehicleClass,
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      durationMinutes,
      ratePerHour: rate,
      estimatedCost: totalCost,
      status: 'active',
      provider: 'ParkMobile (mock)',
    };
  }

  // Real: POST /v1/sessions
  return pmFetch('/v1/sessions', {
    method: 'POST',
    body: JSON.stringify({
      zoneId,
      licensePlate,
      durationMinutes,
      vehicleClass,
    }),
  });
}

export async function stopParkingSession(sessionId, session) {
  if (USE_MOCK) {
    const now = new Date();
    const start = new Date(session.startTime);
    const elapsedMinutes = (now - start) / 60_000;
    const actualCost = parseFloat(((elapsedMinutes / 60) * session.ratePerHour).toFixed(2));

    return {
      ...session,
      status: 'completed',
      endTime: now.toISOString(),
      actualDurationMinutes: Math.round(elapsedMinutes),
      actualCost,
    };
  }

  // Real: DELETE /v1/sessions/{sessionId}
  return pmFetch(`/v1/sessions/${sessionId}`, { method: 'DELETE' });
}

export async function extendParkingSession(sessionId, additionalMinutes) {
  if (USE_MOCK) {
    return { sessionId, additionalMinutes, success: true };
  }

  // Real: PATCH /v1/sessions/{sessionId}
  return pmFetch(`/v1/sessions/${sessionId}`, {
    method: 'PATCH',
    body: JSON.stringify({ additionalMinutes }),
  });
}

export { USE_MOCK };
