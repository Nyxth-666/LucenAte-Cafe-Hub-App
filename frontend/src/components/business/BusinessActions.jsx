import { CalendarCheck, Heart, Share2 } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import { addFavorite, checkIn, getFavoriteFor, removeFavorite } from "../../api/profile";
import { useAuth } from "../../context/useAuth";
import { flattenErrors } from "../../utils/auth";

const buttonClass =
  "flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-text-dark transition hover:bg-background disabled:opacity-60";

// Save / Check in / Share, shown in the business header.
function BusinessActions({ business }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  // Is this place already in the user's saved list?
  const favorite = useQuery({
    queryKey: ["favorite", business.id, user?.id],
    queryFn: () => getFavoriteFor(business.id),
    enabled: Boolean(user),
  });
  const saved = favorite.data?.results?.[0] ?? null;

  const onError = (error) =>
    toast.error(flattenErrors(error.response?.data)[0] || "Something went wrong. Try again.");

  const toggleSave = useMutation({
    mutationFn: async () => {
      if (saved) {
        await removeFavorite(saved.id);
        return "removed";
      }
      await addFavorite(business.id);
      return "saved";
    },
    onSuccess: (result) => {
      toast.success(result === "saved" ? "Saved to your profile." : "Removed from saved places.");
      queryClient.invalidateQueries({ queryKey: ["favorite"] });
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
    },
    onError,
  });

  const visit = useMutation({
    mutationFn: () => checkIn(business.id),
    onSuccess: () => {
      toast.success("Checked in! You’ll find it in your profile.");
      queryClient.invalidateQueries({ queryKey: ["visits"] });
    },
    onError,
  });

  // Visitors can browse freely; saving and checking in need an account.
  function requireLogin(action) {
    if (!user) {
      toast("Log in to save places and check in.");
      navigate("/login", { state: { from: location.pathname } });
      return;
    }
    action();
  }

  async function share() {
    const url = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({ title: business.name, url });
      } catch {
        // the person closed the share sheet: nothing to do
      }
      return;
    }

    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied.");
    } catch {
      toast.error("Couldn’t copy the link.");
    }
  }

  return (
    <div className="flex shrink-0 flex-wrap gap-3">
      <button
        type="button"
        onClick={() => requireLogin(() => toggleSave.mutate())}
        disabled={toggleSave.isPending}
        aria-pressed={Boolean(saved)}
        className={buttonClass}
      >
        <Heart size={17} className={saved ? "fill-error text-error" : ""} />
        {saved ? "Saved" : "Save"}
      </button>

      <button
        type="button"
        onClick={() => requireLogin(() => visit.mutate())}
        disabled={visit.isPending}
        className={buttonClass}
      >
        <CalendarCheck size={17} />
        {visit.isPending ? "Checking in…" : "Check in"}
      </button>

      <button
        type="button"
        onClick={share}
        className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-text-dark transition hover:bg-primary-dark hover:text-white"
      >
        <Share2 size={17} />
        Share
      </button>
    </div>
  );
}

export default BusinessActions;
