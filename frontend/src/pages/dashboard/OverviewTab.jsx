import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, Circle, Star } from "lucide-react";
import toast from "react-hot-toast";

import Panel from "../../components/dashboard/Panel";
import { useBusiness } from "../../components/dashboard/useBusiness";
import { useAuth } from "../../context/useAuth";
import { getFeatures, resubmitBusiness } from "../../api/owner";
import { typeLabel } from "../../constants/business";
import { flattenErrors } from "../../utils/auth";
import { formatDate, to12Hour, todayIndex } from "../../utils/time";

// What the owner should read first, depending on where the application is.
const STATUS_MESSAGE = {
  PENDING: {
    title: "Your application is being reviewed",
    text: "An admin is checking your details and document. This usually takes 1–3 days. Your listing stays hidden until it’s approved.",
    tone: "border-warning/50 bg-warning/10",
  },
  APPROVED: {
    title: "Your listing is live",
    text: "Visitors can now find your place on LucenAte.",
    tone: "border-success/40 bg-success/10",
  },
  REJECTED: {
    title: "Your application wasn’t approved",
    text: "Check your details and verification document, fix anything that’s off, then send it back for review.",
    tone: "border-error/40 bg-error/10",
  },
  SUSPENDED: {
    title: "Your listing is suspended",
    text: "It’s hidden from visitors for now. Email lucenate@gmail.com and we’ll help sort it out.",
    tone: "border-error/40 bg-error/10",
  },
};

function Stage({ state, label }) {
  // state: "done" | "current" | "todo" | "failed"
  const icon =
    state === "done" ? (
      <Check size={14} aria-hidden="true" />
    ) : (
      <Circle size={10} aria-hidden="true" />
    );

  const style = {
    done: "bg-success text-white",
    current: "bg-accent text-white",
    failed: "bg-error text-white",
    todo: "bg-border text-text-secondary",
  }[state];

  return (
    <li className="flex flex-1 flex-col items-center gap-2 text-center">
      <span className={`flex h-7 w-7 items-center justify-center rounded-full ${style}`}>
        {icon}
      </span>
      <span className={`text-xs sm:text-sm ${state === "todo" ? "text-text-secondary" : "font-medium text-text-dark"}`}>
        {label}
      </span>
    </li>
  );
}

function stagesFor(status) {
  if (status === "APPROVED") return ["done", "done", "done"];
  if (status === "REJECTED") return ["done", "failed", "todo"];
  if (status === "SUSPENDED") return ["done", "done", "failed"];
  return ["done", "current", "todo"]; // PENDING
}

function OverviewTab() {
  const { business } = useBusiness();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const features = useQuery({ queryKey: ["features"], queryFn: getFeatures });

  const resubmit = useMutation({
    mutationFn: () => resubmitBusiness(business.id),
    onSuccess: () => {
      toast.success("Sent back for review.");
      queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
    },
    onError: (error) =>
      toast.error(flattenErrors(error.response?.data)[0] || "Couldn’t resubmit. Try again."),
  });

  const message = STATUS_MESSAGE[business.status] ?? STATUS_MESSAGE.PENDING;
  const stages = stagesFor(business.status);

  const location = business.locations?.[0];
  const todayHours = business.operating_hours.find((entry) => entry.day === todayIndex());

  const checklist = [
    {
      done: business.documents.length > 0,
      label: "Upload a verification document",
      to: "/dashboard/business",
    },
    {
      done: business.operating_hours.some((entry) => !entry.is_closed),
      label: "Set your opening hours",
      to: "/dashboard/business",
    },
    {
      done: location?.latitude !== null && location?.latitude !== undefined,
      label: "Pin your entrance on the map",
      to: "/dashboard/business",
    },
    {
      done: business.features.length > 0,
      label: "Choose your features, like Wi-Fi or outdoor seating",
      to: "/dashboard/business",
    },
    {
      done: business.images.length > 0,
      label: "Add a cover photo",
      to: "/dashboard/photos",
    },
    {
      done: business.menu_item_count >= 3,
      label: "Add at least 3 menu items",
      to: "/dashboard/menu",
    },
  ];
  const doneCount = checklist.filter((item) => item.done).length;

  const featureNames = (features.data ?? [])
    .filter((feature) => business.features.includes(feature.id))
    .map((feature) => feature.name);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-text-dark sm:text-3xl">
          Hi, {user.first_name || "there"}
        </h1>
        <p className="mt-1 text-text-secondary">
          Here’s how {business.name} is doing on LucenAte.
        </p>
      </div>

      {/* Where the application stands */}
      <section className={`rounded-2xl border p-5 sm:p-6 ${message.tone}`}>
        <h2 className="font-display text-lg font-bold text-text-dark">{message.title}</h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-text-secondary">{message.text}</p>

        {business.status_reason && (
          <p className="mt-3 max-w-2xl rounded-xl bg-surface/80 px-4 py-3 text-sm text-text-dark">
            <span className="font-semibold">Admin note: </span>
            {business.status_reason}
          </p>
        )}

        <ol className="mt-6 flex items-start" aria-label="Application progress">
          <Stage state={stages[0]} label="Submitted" />
          <Stage state={stages[1]} label="Admin review" />
          <Stage state={stages[2]} label="Live" />
        </ol>

        {business.status === "APPROVED" && (
          <Link
            to={`/businesses/${business.id}`}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-text-dark"
          >
            View your public page
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        )}

        {business.status === "REJECTED" && (
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/dashboard/business"
              className="rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-text-dark"
            >
              Edit details
            </Link>
            <button
              type="button"
              onClick={() => resubmit.mutate()}
              disabled={resubmit.isPending}
              className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {resubmit.isPending ? "Sending…" : "Resubmit for review"}
            </button>
          </div>
        )}
      </section>

      {/* Numbers */}
      <dl className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-surface">
        <div className="p-4 sm:p-6">
          <dt className="text-xs text-text-secondary sm:text-sm">Reviews</dt>
          <dd className="mt-1 font-display text-2xl font-bold text-text-dark sm:text-3xl">
            {business.review_count}
          </dd>
        </div>
        <div className="p-4 sm:p-6">
          <dt className="text-xs text-text-secondary sm:text-sm">Average rating</dt>
          <dd className="mt-1 flex items-baseline gap-1 font-display text-2xl font-bold text-text-dark sm:text-3xl">
            {business.average_rating ? business.average_rating.toFixed(1) : "–"}
            {business.average_rating && (
              <Star size={16} className="fill-warning text-warning" aria-hidden="true" />
            )}
          </dd>
        </div>
        <div className="p-4 sm:p-6">
          <dt className="text-xs text-text-secondary sm:text-sm">Menu items</dt>
          <dd className="mt-1 font-display text-2xl font-bold text-text-dark sm:text-3xl">
            {business.menu_item_count}
          </dd>
        </div>
      </dl>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Checklist */}
        <Panel
          title="Get your listing ready"
          description={`${doneCount} of ${checklist.length} done`}
        >
          <div
            className="mb-4 h-2 overflow-hidden rounded-full bg-border"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={checklist.length}
            aria-valuenow={doneCount}
            aria-label="Listing readiness"
          >
            <div
              className="h-full rounded-full bg-success transition-all"
              style={{ width: `${(doneCount / checklist.length) * 100}%` }}
            />
          </div>

          <ul className="divide-y divide-border">
            {checklist.map((item) => (
              <li key={item.label} className="py-3">
                {item.done ? (
                  <span className="flex items-center gap-3 text-sm text-text-secondary">
                    <Check size={16} className="shrink-0 text-success" aria-hidden="true" />
                    <span className="line-through decoration-border">{item.label}</span>
                  </span>
                ) : (
                  <Link
                    to={item.to}
                    className="flex items-center gap-3 text-sm font-medium text-text-dark transition hover:text-accent"
                  >
                    <Circle size={16} className="shrink-0 text-text-secondary" aria-hidden="true" />
                    {item.label}
                    <ArrowRight size={14} className="ml-auto shrink-0" aria-hidden="true" />
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </Panel>

        {/* What visitors will see */}
        <Panel title="How visitors see you" description={`Listed since ${formatDate(business.created_at)}`}>
          <p className="font-display text-xl font-bold text-text-dark">{business.name}</p>
          <p className="mt-0.5 text-sm text-text-secondary">
            {typeLabel(business.business_type)} · {business.price_range}
            {location && ` · ${location.barangay}`}
          </p>

          <p className="mt-3 line-clamp-3 text-sm leading-6 text-text-secondary">
            {business.description}
          </p>

          {featureNames.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {featureNames.map((name) => (
                <li key={name} className="rounded-full bg-primary/30 px-3 py-1 text-xs text-text-dark">
                  {name}
                </li>
              ))}
            </ul>
          )}

          <p className="mt-5 border-t border-border pt-4 text-sm text-text-secondary">
            Today:{" "}
            <span className="font-medium text-text-dark">
              {!todayHours
                ? "hours not set"
                : todayHours.is_closed
                  ? "Closed"
                  : `${to12Hour(todayHours.opening)} – ${to12Hour(todayHours.closing)}`}
            </span>
          </p>
        </Panel>
      </div>
    </div>
  );
}

export default OverviewTab;
