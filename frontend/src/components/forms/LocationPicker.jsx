import L from "leaflet";
import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";

import { LUCENA_CENTER } from "../../constants/lucena";

// A plain CSS dot, so we don't depend on Leaflet's default marker images
// (which break under Vite bundling).
const pinIcon = L.divIcon({
  className: "",
  html: '<span style="display:block;width:22px;height:22px;border-radius:9999px;background:#7A5C45;border:3px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.45)"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

function ClickToPin({ onPick }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

// Click the map to drop a pin. The pin is optional.
function LocationPicker({ latitude, longitude, onChange }) {
  const hasPin = latitude !== null && longitude !== null;

  return (
    <div>
      {/* "isolate" keeps Leaflet's z-index layers from covering sticky bars */}
      <div className="isolate h-72 overflow-hidden rounded-xl border border-border">
        <MapContainer
          center={hasPin ? [latitude, longitude] : LUCENA_CENTER}
          zoom={hasPin ? 17 : 13}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <ClickToPin onPick={(lat, lng) => onChange({ latitude: lat, longitude: lng })} />

          {hasPin && <Marker position={[latitude, longitude]} icon={pinIcon} />}
        </MapContainer>
      </div>

      <div className="mt-2 flex items-center justify-between gap-3 text-xs text-text-secondary">
        <span>
          {hasPin
            ? `Pinned at ${Number(latitude).toFixed(5)}, ${Number(longitude).toFixed(5)}`
            : "Optional. Click the map to pin your entrance so visitors can find you."}
        </span>

        {hasPin && (
          <button
            type="button"
            onClick={() => onChange({ latitude: null, longitude: null })}
            className="shrink-0 font-medium text-accent hover:underline"
          >
            Remove pin
          </button>
        )}
      </div>
    </div>
  );
}

export default LocationPicker;
