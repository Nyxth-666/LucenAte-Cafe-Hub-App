import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";

import Panel from "../../components/dashboard/Panel";
import BusinessRow from "../../components/admin/BusinessRow";
import { getAdminBusinesses, getAdminStats } from "../../api/admin";

function Stat({ label, value, to, tone = "" }) {
  const body = (
    <>
      <dt className="text-sm text-text-secondary">{label}</dt>
      <dd className={`mt-1 font-display text-3xl font-bold ${tone || "text-text-dark"}`}>{value}</dd>
    </>
  );

  return to ? (
    <Link to={to} className="block p-5 transition hover:bg-background">{body}</Link>
  ) : (
    <div className="p-5">{body}</div>
  );
}

function AdminDashboard() {
  const stats = useQuery({ queryKey: ["admin-stats"], queryFn: getAdminStats });

  const pending = useQuery({
    queryKey: ["admin-businesses", "PENDING", "", 1],
    queryFn: () => getAdminBusinesses({ status: "PENDING" }),
  });

  const counts = stats.data?.businesses;
  const waiting = counts?.PENDING ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-text-dark sm:text-3xl">Overview</h1>
        <p className="mt-1 text-text-secondary">
          {stats.isSuccess
            ? waiting === 0
              ? "Nothing is waiting for review. You’re all caught up."
              : `${waiting} application${waiting > 1 ? "s are" : " is"} waiting for review.`
            : "Loading…"}
        </p>
      </div>

      {stats.isError && (
        <p role="alert" className="text-error">Couldn’t load the numbers. Try refreshing.</p>
      )}

      {counts && (
        <>
          <dl className="grid grid-cols-2 divide-x divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface lg:grid-cols-4 lg:divide-y-0">
            <Stat label="Waiting for review" value={counts.PENDING} to="/admin/businesses?status=PENDING" tone={waiting ? "text-warning" : ""} />
            <Stat label="Live" value={counts.APPROVED} to="/admin/businesses?status=APPROVED" tone="text-success" />
            <Stat label="Rejected" value={counts.REJECTED} to="/admin/businesses?status=REJECTED" />
            <Stat label="Suspended" value={counts.SUSPENDED} to="/admin/businesses?status=SUSPENDED" />
          </dl>

          <dl className="grid grid-cols-2 divide-x divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface lg:grid-cols-4 lg:divide-y-0">
            <Stat label="Members" value={stats.data.users.regular} />
            <Stat label="Business owners" value={stats.data.users.business_owners} />
            <Stat label="Reviews" value={stats.data.reviews} />
            <Stat label="Saved places" value={stats.data.favorites} />
          </dl>
        </>
      )}

      <Panel
        title="Needs review"
        description="Oldest first, so nobody waits too long."
        action={
          <Link
            to="/admin/businesses?status=PENDING"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
          >
            See all <ArrowRight size={14} aria-hidden="true" />
          </Link>
        }
      >
        {pending.isLoading && <p className="text-text-secondary">Loading…</p>}
        {pending.isError && <p role="alert" className="text-error">Couldn’t load the queue.</p>}

        {pending.isSuccess && pending.data.results.length === 0 && (
          <p className="rounded-xl border border-dashed border-accent/50 px-4 py-10 text-center text-sm text-text-secondary">
            No applications waiting. 🎉
          </p>
        )}

        {pending.isSuccess && pending.data.results.length > 0 && (
          <ul className="-mx-5 divide-y divide-border border-y border-border sm:-mx-6">
            {pending.data.results.slice(0, 5).map((business) => (
              <BusinessRow key={business.id} business={business} />
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

export default AdminDashboard;
