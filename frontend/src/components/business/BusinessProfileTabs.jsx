import { useState } from "react";

import BusinessOverview from "./BusinessOverview";
import BusinessMenu from "./BusinessMenu";
import BusinessPhotos from "./BusinessPhotos";
import BusinessReviews from "./BusinessReviews";

const tabs = ["Overview", "Menu", "Photos", "Reviews"];

function BusinessProfileTabs({ business }) {
  const [activeTab, setActiveTab] = useState("Overview");

  return (
    <div className="mt-8">
      {/* Tab navigation */}
      <div className="flex gap-6 overflow-x-auto border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`relative shrink-0 pb-4 text-sm font-semibold transition ${
              activeTab === tab
                ? "text-accent"
                : "text-text-secondary hover:text-text-dark"
            }`}
          >
            {tab}

            {activeTab === tab && (
              <span className="absolute bottom-0 left-0 h-0.5 w-full rounded-full bg-accent" />
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="py-6">
        <div className="py-6">
          {activeTab === "Overview" && (
            <BusinessOverview business={business} />
          )}

          {activeTab === "Menu" && (
            <BusinessMenu business={business} />
          )}

          {activeTab === "Photos" && (
            <BusinessPhotos business={business} />
          )}

          {activeTab === "Reviews" && (
            <BusinessReviews business={business} />
          )}
        </div>
      </div>
    </div>
  );
}

export default BusinessProfileTabs;
