// Kitchen map pin for COOK-S02 (COOK design 3: location is a map pin, Q-01 default; tiles from
// OpenStreetMap via Leaflet, design 11). Click the map to move the pin. No geocoding API is used.
import 'leaflet/dist/leaflet.css';
import { CircleMarker, MapContainer, TileLayer, useMapEvents } from 'react-leaflet';

const PUNE = { lat: 18.5204, lng: 73.8567 }; // map centre before a pin is set (launch city)

function ClickToPin({ onChange }) {
  useMapEvents({
    click(e) {
      onChange({ lat: Number(e.latlng.lat.toFixed(6)), lng: Number(e.latlng.lng.toFixed(6)) });
    },
  });
  return null;
}

export function MapPin({ value, onChange, hint = 'Click the map where your kitchen is.' }) {
  const centre = value ?? PUNE;
  return (
    <div className="map">
      <MapContainer center={[centre.lat, centre.lng]} zoom={value ? 15 : 12} style={{ height: 280 }} scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {value && <CircleMarker center={[value.lat, value.lng]} radius={10} pathOptions={{ color: '#b45309' }} />}
        <ClickToPin onChange={onChange} />
      </MapContainer>
      <p className="muted small">
        {value ? `Pinned at ${value.lat}, ${value.lng}. Click the map to move the pin.` : hint}
      </p>
    </div>
  );
}
