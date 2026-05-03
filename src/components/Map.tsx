import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { ParkingZone, MapCenter } from '../types/parking';
import { getAvailabilityLevel, availabilityColor } from '../types/parking';

function createZoneIcon(zone: ParkingZone, selected: boolean) {
  const level = getAvailabilityLevel(zone);
  const color = availabilityColor(level);
  const size = selected ? 44 : 36;
  return L.divIcon({
    html: `<div style="
      width:${size}px;height:${size}px;
      background:${color};
      border-radius:50%;
      border:${selected ? '3px' : '2px'} solid white;
      box-shadow:${selected ? '0 4px 16px rgba(0,0,0,0.4)' : '0 2px 8px rgba(0,0,0,0.25)'};
      display:flex;align-items:center;justify-content:center;
      color:white;font-weight:700;font-size:10px;
      font-family:system-ui,sans-serif;
      cursor:pointer;
    ">${zone.spotsAvailable === 0 ? 'FULL' : zone.spotsAvailable}</div>`,
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

// Must live inside MapContainer to call useMap()
function CenterController({ center }: { center: MapCenter }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng], center.zoom ?? map.getZoom(), { animate: true });
  }, [center.lat, center.lng, center.zoom, map]);
  return null;
}

interface ZoneMarkersProps {
  zones: ParkingZone[];
  selectedZoneId: string | null;
  onSelectZone: (zone: ParkingZone) => void;
}

function ZoneMarkers({ zones, selectedZoneId, onSelectZone }: ZoneMarkersProps) {
  return zones.map((zone) => {
    const selected = zone.zoneId === selectedZoneId;
    const icon = createZoneIcon(zone, selected);
    return (
      <Marker
        key={zone.zoneId + (selected ? '-sel' : '')}
        position={[zone.lat, zone.lng]}
        icon={icon}
        eventHandlers={{ click: () => onSelectZone(zone) }}
        title={`${zone.name} — Zone #${zone.zoneNumber} — $${zone.rates[0].amount.toFixed(2)}/hr`}
      />
    );
  });
}

interface Props {
  zones: ParkingZone[];
  center: MapCenter;
  selectedZoneId: string | null;
  onSelectZone: (zone: ParkingZone) => void;
}

export default function Map({ zones, center, selectedZoneId, onSelectZone }: Props) {
  const initialCenter = useMemo<[number, number]>(
    () => [center.lat, center.lng],
    // Only used for the initial mount — MapContainer ignores prop changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return (
    <MapContainer
      center={initialCenter}
      zoom={center.zoom ?? 15}
      style={{ width: '100%', height: '100%' }}
      zoomControl={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      <CenterController center={center} />
      <ZoneMarkers
        zones={zones}
        selectedZoneId={selectedZoneId}
        onSelectZone={onSelectZone}
      />
    </MapContainer>
  );
}
