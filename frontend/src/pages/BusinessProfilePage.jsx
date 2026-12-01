import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { getBusinessById } from "../api/discovery";
import BusinessProfileHeader from "../components/business/BusinessProfileHeader";
import BusinessProfileTabs from "../components/business/BusinessProfileTabs";
import BusinessSidebar from "../components/business/BusinessSidebar";
import BusinessMenu from "../components/business/BusinessMenu";

function BusinessProfilePage() {
  const { id } = useParams();

  const {
    data: business,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["business", id],
    queryFn: () => getBusinessById(id),
  });

  if (isLoading) {
    return (
      <main className="min-h-screen bg-background px-5 py-16 text-center">
        <p className="text-text-secondary">
          Loading business profile...
        </p>
      </main>
    );
  }

  if (isError || !business) {
    return (
      <main className="min-h-screen bg-background px-5 py-16 text-center">
        <h1 className="text-xl font-bold text-text-dark">
          Business not found
        </h1>

        <p className="mt-2 text-text-secondary">
          This business may no longer be available.
        </p>

        <Link
          to="/explore"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-text-dark"
        >
          <ArrowLeft size={16} />
          Back to Explore
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-10">

        <Link
          to="/explore"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-text-secondary transition hover:text-text-dark"
        >
          <ArrowLeft size={16} />
          Back to Explore
        </Link>

        <BusinessProfileHeader business={business} />

        <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_340px]">
          <BusinessProfileTabs business={business} />

          <BusinessSidebar business={business} />
        </div>
      </div>
    </main>
  );
}

export default BusinessProfilePage;
