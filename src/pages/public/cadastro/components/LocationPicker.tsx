import { useEffect } from 'react';
import { Box } from '@mui/material';
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import type { LatLngTuple } from 'leaflet';
import 'leaflet/dist/leaflet.css';

const FALLBACK_CENTER: LatLngTuple = [-23.5505, -46.6333];

interface LocationPickerProps {
  position: LatLngTuple | null;
  onSelect: (position: LatLngTuple) => void;
}

export function LocationPicker({ position, onSelect }: LocationPickerProps) {
  const center = position ?? FALLBACK_CENTER;

  return (
    <Box
      sx={{
        height: { xs: 250, sm: 320 },
        overflow: 'hidden',
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        '& .leaflet-container': { width: '100%', height: '100%', bgcolor: '#172019' },
        '& .leaflet-control-attribution': { fontSize: 9 },
      }}
    >
      <MapContainer center={center} zoom={position ? 14 : 11} scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <MapClickHandler onSelect={onSelect} />
        <MapViewport position={position} />
        {position && (
          <CircleMarker
            center={position}
            radius={10}
            pathOptions={{ color: '#24351b', weight: 3, fillColor: '#b8ec72', fillOpacity: 1 }}
          />
        )}
      </MapContainer>
    </Box>
  );
}

function MapClickHandler({ onSelect }: Pick<LocationPickerProps, 'onSelect'>) {
  useMapEvents({
    click: ({ latlng }) => onSelect([latlng.lat, latlng.lng]),
  });

  return null;
}

function MapViewport({ position }: Pick<LocationPickerProps, 'position'>) {
  const map = useMap();

  useEffect(() => {
    if (position) map.flyTo(position, Math.max(map.getZoom(), 14), { duration: 0.5 });
  }, [map, position?.[0], position?.[1]]);

  return null;
}
