import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, HeartOff } from "lucide-react";
import toast from "react-hot-toast";

import EmptyState from "../../components/profile/EmptyState";
import PlaceCard from "../../components/profile/PlaceCard";
import PaginationBar from "../../components/ui/PaginationBar";
import { getFavorites, removeFavorite } from "../../api/profile";

function SavedTab() {
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();

  const favorites = useQuery({
    queryKey: ["favorites", page],
    queryFn: () => getFavorites(page),
    placeholderData: keepPreviousData,
  });

  const remove = useMutation({
    mutationFn: (favorite) => removeFavorite(favorite.id),
    onSuccess: () => {
      toast.success("Removed from saved places.");
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      queryClient.invalidateQueries({ queryKey: ["favorite"] }); // the heart on business pages
    },
    onError: () => toast.error("Couldn’t remove it. Try again."),
  });

  if (favorites.isLoading) return <p className="text-text-secondary">Loading…</p>;
  if (favorites.isError) return <p role="alert" className="text-error">Couldn’t load your saved places.</p>;

  const { results, count, next, previous } = favorites.data;

  if (results.length === 0 && page === 1) {
    return (
      <EmptyState
        icon={Heart}
        title="No saved places yet"
        text="Tap Save on any café or restaurant and it will show up here."
      />
    );
  }

  return (
    <>
      <p className="mb-4 text-sm text-text-secondary">
        {count} saved place{count === 1 ? "" : "s"}
      </p>

      <ul className="space-y-4">
        {results.map((favorite) => (
          <PlaceCard
            key={favorite.id}
            businessId={favorite.business}
            name={favorite.business_name}
            type={favorite.business_type}
            price={favorite.price_range}
            barangay={favorite.barangay}
            image={favorite.cover_image}
            actions={
              <button
                type="button"
                onClick={() => remove.mutate(favorite)}
                disabled={remove.isPending}
                aria-label={`Remove ${favorite.business_name} from saved places`}
                className="rounded-lg p-2 text-text-secondary transition hover:bg-error/10 hover:text-error"
              >
                <HeartOff size={18} />
              </button>
            }
          />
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

export default SavedTab;
