import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Clock,
  MapPin,
  Phone,
  Mail,
  ChevronDown,
  ChevronUp,
  ArrowUpRight,
} from "lucide-react";

function BusinessSidebar({ business }) {
  const [showAllHours, setShowAllHours] = useState(false);
  const navigate = useNavigate();

  const location = business.locations?.[0];
  const hours = business.operating_hours || [];

  const visibleHours = showAllHours ? hours : hours.slice(0, 3);

  const fullAddress = location
    ? [
        location.street_address,
        location.barangay,
        location.city,
        location.province,
      ]
        .filter(Boolean)
        .join(", ")
    : "Address not available";

  const formatTime = (time) => {
    if (!time) return "";

    const [hour, minute] = time.split(":");
    const date = new Date();
    date.setHours(Number(hour), Number(minute));

    return date.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const handleViewOnMap = () => {
    navigate(`/map?business=${business.id}`);
  };

  return (
    <aside className="space-y-6 lg:sticky lg:top-24">

      {/* Operating Hours */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <div className="flex items-center gap-2">
          <Clock size={20} className="text-accent" />
          <h2 className="text-lg font-bold text-text-dark">
            Operating Hours
          </h2>
        </div>

        {hours.length > 0 ? (
          <div className="mt-5 space-y-4">
            {visibleHours.map((item) => (
              <div
                key={item.day}
                className="flex items-start justify-between gap-4 text-sm"
              >
                <span className="text-text-secondary">
                  {item.day_name}
                </span>

                <span className="text-right font-medium text-text-dark">
                  {item.is_closed
                    ? "Closed"
                    : `${formatTime(item.opening)} - ${formatTime(item.closing)}`}
                </span>
              </div>
            ))}

            {hours.length > 3 && (
              <button
                type="button"
                onClick={() => setShowAllHours(!showAllHours)}
                className="flex items-center gap-1 pt-2 text-sm font-semibold text-accent hover:text-primary-dark"
              >
                {showAllHours ? "Show less" : "See all hours"}

                {showAllHours ? (
                  <ChevronUp size={16} />
                ) : (
                  <ChevronDown size={16} />
                )}
              </button>
            )}
          </div>
        ) : (
          <p className="mt-4 text-sm text-text-secondary">
            Operating hours are not available yet.
          </p>
        )}
      </section>

      {/* Location */}
      <button
        type="button"
        onClick={handleViewOnMap}
        className="group w-full rounded-2xl border border-border bg-surface p-6 text-left transition hover:border-accent hover:shadow-md"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin size={20} className="text-accent" />
            <h2 className="text-lg font-bold text-text-dark">
              Location
            </h2>
          </div>

          <ArrowUpRight
            size={18}
            className="text-text-secondary transition group-hover:text-accent"
          />
        </div>

        <p className="mt-4 text-sm leading-6 text-text-secondary">
          {fullAddress}
        </p>

        <p className="mt-4 text-xs font-semibold text-accent">
          View on map
        </p>
      </button>

      {/* Contact */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="text-lg font-bold text-text-dark">
          Contact Information
        </h2>

        <div className="mt-5 space-y-4">
          {business.phone_number && (
            <a
              href={`tel:${business.phone_number}`}
              className="flex items-center gap-3 text-sm text-text-secondary transition hover:text-accent"
            >
              <Phone size={18} className="shrink-0 text-accent" />
              {business.phone_number}
            </a>
          )}

          {business.email && (
            <a
              href={`mailto:${business.email}`}
              className="flex items-center gap-3 break-all text-sm text-text-secondary transition hover:text-accent"
            >
              <Mail size={18} className="shrink-0 text-accent" />
              {business.email}
            </a>
          )}

          {!business.phone_number && !business.email && (
            <p className="text-sm text-text-secondary">
              No contact information available yet.
            </p>
          )}
        </div>
      </section>

    </aside>
  );
}

export default BusinessSidebar;
