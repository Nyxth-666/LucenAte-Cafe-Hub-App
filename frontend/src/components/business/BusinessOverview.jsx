  import { Info, Wifi, Wind, BookOpen, Trees, Plug, PawPrint } from "lucide-react";

const featureIcons = {
  "Wi-fi": Wifi,
  "Air-conditioned": Wind,
  "Study-friendly": BookOpen,
  "Outdoor seating": Trees,
  "Power outlets": Plug,
  "Pet-friendly": PawPrint,
};

function BusinessOverview({ business }) {
  const features = business.features || [];

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.5fr_1fr]">

      {/* About */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <div className="flex items-center gap-2">
          <Info size={20} className="text-accent" />
          <h2 className="text-lg font-bold text-text-dark">
            About this place
          </h2>
        </div>

        <p className="mt-4 text-sm leading-7 text-text-secondary">
          {business.description || "No description available yet."}
        </p>
      </section>

      {/* Facilities */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="text-lg font-bold text-text-dark">
          What this place offers
        </h2>

        {features.length > 0 ? (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
            {features.map((feature) => {
              const Icon = featureIcons[feature];

              return (
                <div key={feature} className="flex items-center gap-3">
                  {Icon ? (
                    <Icon size={19} className="text-accent" />
                  ) : (
                    <Info size={19} className="text-accent" />
                  )}

                  <span className="text-sm text-text-secondary">
                    {feature}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-4 text-sm text-text-secondary">
            No facilities have been listed yet.
          </p>
        )}
      </section>

    </div>
  );
}

export default BusinessOverview;
