import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { getBusinesses } from "../api/discovery";

import SurprisePreferences from "../components/surprise/SurprisePreferences";
import SurpriseResult from "../components/surprise/SurpriseResult";

function SurprisePage() {
  const [preferences, setPreferences] = useState(null);
  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const [seenBusinesses, setSeenBusinesses] = useState([]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["surprise-businesses"],
    queryFn: () => getBusinesses(),
  });

  const businesses = data?.results || [];

  function getMatchingBusinesses(selectedPreferences) {
    return businesses.filter((business) => {
      const matchesCategory =
        !selectedPreferences.craving ||
        selectedPreferences.craving === "Surprise me" ||
        (selectedPreferences.craving === "Coffee" &&
          business.business_type === "CAFE") ||
        (selectedPreferences.craving === "Full meal" &&
          business.business_type === "RESTAURANT");

      const matchesBudget =
        !selectedPreferences.budget ||
        business.price_range === selectedPreferences.budget;

      const matchesVibes =
        selectedPreferences.vibes.length === 0 ||
        selectedPreferences.vibes.every((vibe) =>
          business.features?.some(
            (feature) =>
              feature.toLowerCase() === vibe.toLowerCase()
          )
        );

      const matchesHiddenGems =
        !selectedPreferences.includeHiddenGems ||
        (business.review_count ?? 0) <= 5;

      return (
        matchesCategory &&
        matchesBudget &&
        matchesVibes &&
        matchesHiddenGems
      );
    });
  }

  function handleSurprise(selectedPreferences) {
    setPreferences(selectedPreferences);
    setSeenBusinesses([]);
    setSelectedBusiness(null);

    const matches = getMatchingBusinesses(selectedPreferences);

    if (matches.length === 0) return;

    const randomBusiness =
      matches[Math.floor(Math.random() * matches.length)];

    setSelectedBusiness(randomBusiness);
    setSeenBusinesses([randomBusiness.id]);
  }

  function handleTryAnother() {
    if (!preferences) return;

    const matches = getMatchingBusinesses(preferences);

    const unseenBusinesses = matches.filter(
      (business) => !seenBusinesses.includes(business.id)
    );

    if (unseenBusinesses.length === 0) return;

    const randomBusiness =
      unseenBusinesses[
        Math.floor(Math.random() * unseenBusinesses.length)
      ];

    setSelectedBusiness(randomBusiness);

    setSeenBusinesses((previous) => [
      ...previous,
      randomBusiness.id,
    ]);
  }

  if (isLoading) {
    return (
      <main className="min-h-screen bg-background px-5 py-16 text-center">
        <p className="text-sm text-text-secondary">
          Finding places around Lucena...
        </p>
      </main>
    );
  }

  if (isError) {
    return (
      <main className="min-h-screen bg-background px-5 py-16 text-center">
        <p className="text-sm text-error">
          Unable to load businesses. Please try again later.
        </p>
      </main>
    );
  }

  const matchingCount = preferences
    ? getMatchingBusinesses(preferences).length
    : 0;

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-10">

        <header className="mb-10 text-center">
          <h1 className="font-serif text-3xl font-semibold text-text-dark sm:text-4xl">
            Can't decide where to go?
          </h1>

          <p className="mt-3 text-sm text-text-secondary sm:text-base">
            Tell us what you're in the mood for and we'll pick a place for you.
            <br />
            Skip any filter you don't care about.
          </p>
        </header>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[0.8fr_1.2fr]">

          <SurprisePreferences onSubmit={handleSurprise} />

          <div>
            {preferences && !selectedBusiness && (
              <div className="mb-4 rounded-xl border border-border bg-surface p-5 text-center">
                <p className="font-semibold text-text-dark">
                  No matching places found.
                </p>

                <p className="mt-2 text-sm text-text-secondary">
                  Try removing some preferences.
                </p>
              </div>
            )}

            <SurpriseResult
              business={selectedBusiness}
              preferences={preferences || {}}
              remainingCount={Math.max(
                matchingCount - seenBusinesses.length,
                0
              )}
              onTryAnother={handleTryAnother}
              onChangeMood={() => {
                setSelectedBusiness(null);
                setPreferences(null);
                setSeenBusinesses([]);
              }}
            />
          </div>

        </div>
      </div>
    </main>
  );
}

export default SurprisePage;
