import { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import SearchBar from './components/SearchBar';
import Map from './components/Map';
import SpotPanel from './components/SpotPanel';
import ActiveSessions from './components/ActiveSessions';
import { useGeolocation } from './hooks/useGeolocation';
import { fetchNearbyZones } from './api/parking';
import type { ParkingZone, MapCenter, ParkingSession } from './types/parking';
import { Loader, MapPin } from 'lucide-react';

const NYC_DEFAULT: MapCenter = { lat: 40.758, lng: -73.9855, zoom: 15 };

export default function App() {
  const geo = useGeolocation();

  const [mapCenter, setMapCenter] = useState<MapCenter>(NYC_DEFAULT);
  const [zones, setZones] = useState<ParkingZone[]>([]);
  const [zonesLoading, setZonesLoading] = useState(false);
  const [selectedZone, setSelectedZone] = useState<ParkingZone | null>(null);
  const [sessions, setSessions] = useState<ParkingSession[]>([]);
  const [showSessions, setShowSessions] = useState(false);
  const [initialLocated, setInitialLocated] = useState(false);

  // Load zones whenever the map center changes
  const loadZones = useCallback(async (lat: number, lng: number) => {
    setZonesLoading(true);
    try {
      const data = await fetchNearbyZones(lat, lng, 1000);
      setZones(data);
    } catch (err) {
      console.error('Failed to load zones:', err);
    } finally {
      setZonesLoading(false);
    }
  }, []);

  // Use geolocation on first load
  useEffect(() => {
    if (!geo.loading && !initialLocated) {
      setInitialLocated(true);
      if (geo.lat && geo.lng) {
        const center = { lat: geo.lat, lng: geo.lng, zoom: 15 };
        setMapCenter(center);
        loadZones(geo.lat, geo.lng);
      } else {
        // Fall back to NYC
        loadZones(NYC_DEFAULT.lat, NYC_DEFAULT.lng);
      }
    }
  }, [geo, initialLocated, loadZones]);

  function handleSearchSelect(lat: number, lng: number) {
    const center = { lat, lng, zoom: 15 };
    setMapCenter(center);
    setSelectedZone(null);
    loadZones(lat, lng);
  }

  function handleLocate() {
    if (geo.lat && geo.lng) {
      const center = { lat: geo.lat, lng: geo.lng, zoom: 16 };
      setMapCenter(center);
      loadZones(geo.lat, geo.lng);
    }
  }

  function handleSelectZone(zone: ParkingZone) {
    setSelectedZone(zone);
    setShowSessions(false);
  }

  function handleSessionStarted(session: ParkingSession) {
    setSessions((prev) => [session, ...prev]);
  }

  function handleSessionUpdated(updated: ParkingSession) {
    setSessions((prev) => prev.map((s) => (s.sessionId === updated.sessionId ? updated : s)));
  }

  const activeCount = sessions.filter((s) => s.status === 'active').length;

  return (
    <div className="flex flex-col h-screen bg-gray-100 overflow-hidden">
      <Header
        activeCount={activeCount}
        onShowSessions={() => {
          setShowSessions(true);
          setSelectedZone(null);
        }}
        onLocate={handleLocate}
      />

      {/* Search bar floating above map */}
      <div className="absolute top-16 left-1/2 -translate-x-1/2 z-[400] w-full max-w-md px-4 pt-3">
        <SearchBar onSelect={handleSearchSelect} />
      </div>

      {/* Map fills remaining height */}
      <div className="flex-1 relative">
        <Map
          zones={zones}
          center={mapCenter}
          selectedZoneId={selectedZone?.zoneId ?? null}
          onSelectZone={handleSelectZone}
        />

        {/* Loading indicator */}
        {zonesLoading && (
          <div className="absolute top-4 right-4 z-[400] bg-white rounded-xl shadow px-3 py-2 flex items-center gap-2 text-sm text-gray-600">
            <Loader size={14} className="animate-spin" />
            Loading spots…
          </div>
        )}

        {/* Zone count badge */}
        {!zonesLoading && zones.length > 0 && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[400] bg-white rounded-full shadow-lg px-4 py-2 flex items-center gap-2 text-sm text-gray-700">
            <MapPin size={14} className="text-green-500" />
            <span>
              <strong>{zones.length}</strong> parking zones nearby
            </span>
          </div>
        )}

        {/* Empty state */}
        {!zonesLoading && zones.length === 0 && initialLocated && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[400] bg-white rounded-xl shadow-lg px-4 py-3 text-sm text-gray-600 text-center max-w-xs">
            No ParkMobile zones found nearby. Try searching a different location.
          </div>
        )}

        {/* Spot detail panel (left slide-in) */}
        {selectedZone && (
          <SpotPanel
            zone={selectedZone}
            onClose={() => setSelectedZone(null)}
            onSessionStarted={handleSessionStarted}
          />
        )}

        {/* Sessions panel (right slide-in) */}
        {showSessions && (
          <ActiveSessions
            sessions={sessions}
            onClose={() => setShowSessions(false)}
            onSessionUpdated={handleSessionUpdated}
          />
        )}
      </div>
    </div>
  );
}
