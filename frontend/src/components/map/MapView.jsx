import { useEffect, useRef } from "react";
import L from "leaflet";
import { Link } from "react-router-dom";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";

import { pinIcon, selectedPinIcon } from "./pinIcon";

const LUCENA_CENTER = [13.9411, 121.6234];

function MapController({ businesses, selectedBusiness }) {
  const map = useMap();

  useEffect(() => {
    if (selectedBusiness) {
      map.flyTo(selectedBusiness.position, 16, { duration: 1 });
      return;
    }

    if (businesses.length > 0) {
      map.fitBounds(L.latLngBounds(businesses.map((item) => item.position)), {
        padding: [60, 60],
        maxZoom: 16,
      });
    }
  }, [selectedBusiness, businesses, map]);

  return null;
}

function BusinessMarker({ business, selected, onSelect }) {
  const markerRef = useRef(null);

  useEffect(() => {
    if (selected) markerRef.current?.openPopup();
  }, [selected]);

  const location = business.locations?.[0];

  return (
    <Marker
      ref={markerRef}
      position={business.position}
      icon={selected ? selectedPinIcon : pinIcon}
      zIndexOffset={selected ? 1000 : 0}
      eventHandlers={{ click: () => onSelect(business) }}
    >
      <Popup>
        <div className="min-w-40">
          <h3 className="m-0 text-base font-semibold text-text-dark">
            {business.name}
          </h3>
          <p className="mb-0 mt-1 text-sm text-text-secondary">
            {business.type} · {business.price_range}
          </p>
          {location && (
            <p className="mb-0 mt-1 text-xs text-text-secondary">
              {location.street_address}, {location.barangay}
            </p>
          )}
          <Link
            to={`/businesses/${business.id}`}
            className="mt-2 inline-block text-sm font-semibold text-accent hover:underline"
          >
            View details
          </Link>
        </div>
      </Popup>
    </Marker>
  );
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

        <MapController
          businesses={businesses}
          selectedBusiness={selectedBusiness}
        />

        {businesses.map((business) => (
          <BusinessMarker
            key={business.id}
            business={business}
            selected={selectedBusiness?.id === business.id}
            onSelect={onSelectBusiness}
          />
        ))}
      </MapContainer>
    </div>
  );
}

export default MapView;
