import L from "leaflet";

// Our own pin, drawn in SVG. Leaflet's default marker images don't load
// under Vite, which is why markers can show up broken or invisible.
function makePin(fill, width, height) {
  return L.divIcon({
    className: "",
    html: `<svg width="${width}" height="${height}" viewBox="0 0 32 40" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))"><path d="M16 1C7.7 1 1 7.7 1 16c0 10.6 15 23 15 23s15-12.4 15-23C31 7.7 24.3 1 16 1z" fill="${fill}" stroke="#fff" stroke-width="2"/><circle cx="16" cy="16" r="5.5" fill="#fff"/></svg>`,
    iconSize: [width, height],
    iconAnchor: [width / 2, height],
    popupAnchor: [0, -height + 6],
  });
}

export const pinIcon = makePin("#A88B72", 32, 40);
export const selectedPinIcon = makePin("#7A5C45", 40, 50);
