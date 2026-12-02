import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";

const LUCENA_CENTER = [13.9411, 121.6234];

function MapController({ selectedBusiness }) {
  const map = useMap();

  useEffect(() => {
    if (selectedBusiness) {
      map.flyTo(selectedBusiness.position, 16, {
        duration: 1.5,
      });
    }
  }, [selectedBusiness, map]);

  return null;
}

function MapView({ businesses, selectedBusiness, onSelectBusiness }) {
  return (
    <div className="h-full w-full">
      <MapContainer
        center={LUCENA_CENTER}
        zoom={14}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapController selectedBusiness={selectedBusiness} />

        {businesses.map((business) => (
          <Marker
            key={business.id}
            position={business.position}
            eventHandlers={{
              click: () => onSelectBusiness(business),
            }}
          >
            {selectedBusiness?.id === business.id && (
              <Popup>
                <div>
                  <h3 className="font-semibold">{business.name}</h3>
                  <p>{business.type}</p>
                </div>
              </Popup>
            )}
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

export default MapView;
