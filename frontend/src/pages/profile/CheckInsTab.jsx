import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarCheck, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

import EmptyState from "../../components/profile/EmptyState";
import PlaceCard from "../../components/profile/PlaceCard";
import PaginationBar from "../../components/ui/PaginationBar";
import { deleteVisit, getVisits } from "../../api/profile";

const when = (iso) =>
  new Date(iso).toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

function CheckInsTab() {
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();

  const visits = useQuery({
    queryKey: ["visits", page],
    queryFn: () => getVisits(page),
    placeholderData: keepPreviousData,
  });

  const remove = useMutation({
    mutationFn: (visit) => deleteVisit(visit.id),
    onSuccess: () => {
      toast.success("Check-in removed.");
      queryClient.invalidateQueries({ queryKey: ["visits"] });
    },
    onError: () => toast.error("Couldn’t remove it. Try again."),
  });

  if (visits.isLoading) return <p className="text-text-secondary">Loading…</p>;
  if (visits.isError) return <p role="alert" className="text-error">Couldn’t load your check-ins.</p>;

  const { results, count, next, previous } = visits.data;

  if (results.length === 0 && page === 1) {
    return (
      <EmptyState
        icon={CalendarCheck}
        title="No check-ins yet"
        text="Visited a place? Tap Check in on its page to keep a record of where you’ve been."
      />
    );
  }

  return (
    <>
      <p className="mb-4 text-sm text-text-secondary">
        {count} check-in{count === 1 ? "" : "s"}
      </p>

      <ul className="space-y-4">
        {results.map((visit) => (
          <PlaceCard
            key={visit.id}
            businessId={visit.business}
            name={visit.business_name}
            type={visit.business_type}
            price={visit.price_range}
            barangay={visit.barangay}
            image={visit.cover_image}
            actions={
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("Remove this check-in?")) remove.mutate(visit);
                }}
                disabled={remove.isPending}
                aria-label={`Remove check-in at ${visit.business_name}`}
                className="rounded-lg p-2 text-text-secondary transition hover:bg-error/10 hover:text-error"
              >
                <Trash2 size={18} />
              </button>
            }
          >
            <p className="mt-2 flex items-center gap-1.5 text-sm text-text-secondary">
              <CalendarCheck size={14} aria-hidden="true" />
              {when(visit.visited_at)}
            </p>
            {visit.note && <p className="mt-1 text-sm text-text-dark">“{visit.note}”</p>}
          </PlaceCard>
        ))}
      </ul>

      <PaginationBar
        page={page}
        hasPrevious={Boolean(previous)}
        hasNext={Boolean(next)}
        onPrevious={() => setPage((current) => current - 1)}
        onNext={() => setPage((current) => current + 1)}
      />
    </>
  );
}

export default CheckInsTab;
