import { useEffect, useState } from 'react';
import { Box, IconButton, Paper, Stack, Tooltip, Typography } from '@mui/material';
import { LocationOnOutlined, MyLocationOutlined } from '@mui/icons-material';
import * as L from 'leaflet';
import type { LatLngTuple, Map as LeafletMap, Marker as LeafletMarker } from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const FALLBACK_CENTER: LatLngTuple = [-23.5505, -46.6333];
const markerIcon = L.divIcon({
  className: 'zssn-marker-wrapper',
  html: '<span class="zssn-marker-dot"></span>',
  iconSize: [34, 34],
  iconAnchor: [17, 17],
});

interface LocationPickerProps {
  position: LatLngTuple | null;
  onSelect: (position: LatLngTuple) => void;
}

export function LocationPicker({ position, onSelect }: LocationPickerProps) {
  const center = position ?? FALLBACK_CENTER;
  const [map, setMap] = useState<LeafletMap | null>(null);

  return (
    <Box
      sx={{
        position: 'relative',
        height: { xs: 280, sm: 360 },
        overflow: 'hidden',
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        bgcolor: '#172019',
        '& .leaflet-container': { width: '100%', height: '100%', bgcolor: '#172019' },
        '& .leaflet-tile-pane': { filter: 'brightness(.78) saturate(.78)' },
        '& .leaflet-control-attribution': { fontSize: 9, color: '#5e695f', bgcolor: 'rgba(17,21,18,.8)' },
        '& .leaflet-control-attribution a': { color: '#9cae8d' },
        '& .leaflet-control-zoom a': { color: '#e9e9e2', bgcolor: '#191f1b', borderColor: '#343d36' },
        '& .leaflet-control-zoom a:hover': { bgcolor: '#283322' },
        '& .zssn-marker-wrapper': { border: 0, bgcolor: 'transparent', cursor: 'grab' },
        '& .zssn-marker-wrapper:active': { cursor: 'grabbing' },
        '& .zssn-marker-dot': {
          display: 'block',
          width: 30,
          height: 30,
          border: '4px solid #182218',
          borderRadius: '50%',
          bgcolor: '#b8ec72',
          boxShadow: '0 0 0 5px rgba(184,236,114,.28), 0 3px 12px rgba(0,0,0,.55)',
        },
      }}
    >
      <MapContainer center={center} zoom={position ? 14 : 11} scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <MapInstance onReady={setMap} />
        <MapClickHandler onSelect={onSelect} />
        <MapViewport position={position} />
        {position && (
          <Marker
            position={position}
            icon={markerIcon}
            draggable
            bubblingMouseEvents={false}
            eventHandlers={{
              dragend: (event) => {
                const marker = event.target as LeafletMarker;
                const { lat, lng } = marker.getLatLng();
                onSelect([lat, lng]);
              },
            }}
          />
        )}
      </MapContainer>

      <Paper
        elevation={5}
        sx={{
          position: 'absolute',
          zIndex: 1000,
          right: 12,
          bottom: 28,
          maxWidth: 'calc(100% - 72px)',
          px: 1.25,
          py: 0.75,
          border: 1,
          borderColor: '#39433b',
          bgcolor: 'rgba(21,26,22,.94)',
          pointerEvents: 'none',
        }}
      >
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          <LocationOnOutlined color={position ? 'success' : 'disabled'} sx={{ fontSize: 16 }} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.2 }}>
              {position ? 'PONTO SELECIONADO' : 'LOCALIZAÇÃO NÃO DEFINIDA'}
            </Typography>
            <Typography variant="caption" sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'monospace', fontSize: 10 }}>
              {position ? `${position[0].toFixed(6)}, ${position[1].toFixed(6)}` : 'Clique no mapa para marcar'}
            </Typography>
          </Box>
        </Stack>
      </Paper>

      <Tooltip title="Centralizar no ponto selecionado" placement="left">
        <span>
          <IconButton
            aria-label="Centralizar mapa no ponto selecionado"
            disabled={!position}
            onClick={() => {
              if (position) map?.flyTo(position, Math.max(map.getZoom(), 14), { duration: 0.5 });
            }}
            sx={{
              position: 'absolute',
              zIndex: 1000,
              top: 12,
              right: 12,
              width: 38,
              height: 38,
              border: 1,
              borderColor: '#39433b',
              borderRadius: 1.5,
              color: 'primary.main',
              bgcolor: 'rgba(21,26,22,.94)',
              '&:hover': { bgcolor: '#283322' },
              '&.Mui-disabled': { color: '#687269', bgcolor: 'rgba(21,26,22,.84)' },
            }}
          >
            <MyLocationOutlined fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>
    </Box>
  );
}

function MapInstance({ onReady }: { onReady: (map: LeafletMap) => void }) {
  const map = useMap();

  useEffect(() => onReady(map), [map, onReady]);
  return null;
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
