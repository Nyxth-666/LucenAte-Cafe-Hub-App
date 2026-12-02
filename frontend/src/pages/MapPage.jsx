import { useState } from "react";
import MapView from "../components/map/MapView";
import MapBusinessList from "../components/map/MapBusinessList";

const SAMPLE_BUSINESSES = [
  {
    id: 1,
    name: "Sample Coffee Shop",
    type: "Cafe",
    position: [13.9418, 121.6175],
  },
  {
    id: 2,
    name: "Sample Restaurant",
    type: "Restaurant",
    position: [13.9365, 121.6255],
  },
  {
    id: 3,
    name: "Sample Hidden Gem",
    type: "Cafe",
    position: [13.946, 121.631],
  },
];

function MapPage() {
  const [selectedBusiness, setSelectedBusiness] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");

  const filteredBusinesses = SAMPLE_BUSINESSES.filter((business) =>
  business.name.toLowerCase().includes(searchQuery.toLowerCase())
);

  return (
    <main className="min-h-screen bg-background">
      <div className="flex h-[calc(100vh-130px)]">
        <aside className="w-[360px] shrink-0 overflow-y-auto border-r border-border bg-surface">
          <div className="p-6">
            <h1 className="text-xl font-semibold text-text-dark">
              Explore Lucena
            </h1>

            <p className="mt-1 text-sm text-text-secondary">
              Find local places around the city.
            </p>

            <div className="px-6 pb-4">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search cafes and restaurants..."
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-text-dark outline-none transition focus:border-accent"
              />
            </div>
          </div>

          <div className="px-6 pb-6">
            <h2 className="mb-4 text-sm font-semibold text-text-dark">
              Places to explore ({filteredBusinesses.length})
            </h2>

            <MapBusinessList
              businesses={filteredBusinesses}
              selectedBusiness={selectedBusiness}
              onSelectBusiness={setSelectedBusiness}
            />
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <MapView
            businesses={SAMPLE_BUSINESSES}
            selectedBusiness={selectedBusiness}
            onSelectBusiness={setSelectedBusiness}
          />
        </section>
      </div>
    </main>
  );
}

export default MapPage;
