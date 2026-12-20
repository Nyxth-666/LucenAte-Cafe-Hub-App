import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, FileText, MapPin, Pencil } from "lucide-react";
import toast from "react-hot-toast";

import Panel from "../../components/dashboard/Panel";
import StatusBadge from "../../components/dashboard/StatusBadge";
import ReasonDialog from "../../components/admin/ReasonDialog";
import { primaryButton, secondaryButton } from "../../components/forms/styles";
import {
  approveBusiness,
  downloadDocument,
  getAdminBusiness,
  reinstateBusiness,
  rejectBusiness,
  suspendBusiness,
} from "../../api/admin";
import { DAYS, typeLabel } from "../../constants/business";
import { flattenErrors } from "../../utils/auth";
import { formatDate, to12Hour } from "../../utils/time";
import { cardImage } from "../../utils/cloudinary";

function Field({ label, children }) {
  return (
    <div>
      <dt className="text-sm text-text-secondary">{label}</dt>
      <dd className="mt-0.5 font-medium text-text-dark">{children || "–"}</dd>
    </div>
  );
}

function AdminBusinessDetail() {
  const { id } = useParams();
  const queryClient = useQueryClient();

  // null | "reject" | "suspend"
  const [dialog, setDialog] = useState(null);

  const { data: business, isLoading, isError } = useQuery({
    queryKey: ["admin-business", id],
    queryFn: () => getAdminBusiness(id),
  });

  function refresh() {
    queryClient.invalidateQueries({ queryKey: ["admin-business", id] });
    queryClient.invalidateQueries({ queryKey: ["admin-businesses"] });
    queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
  }

  const onError = (error) =>
    toast.error(flattenErrors(error.response?.data)[0] || "Something went wrong. Try again.");

  const approve = useMutation({
    mutationFn: () => approveBusiness(id),
    onSuccess: () => { toast.success("Approved. It’s live now."); refresh(); },
    onError,
  });

  const reinstate = useMutation({
    mutationFn: () => reinstateBusiness(id),
    onSuccess: () => { toast.success("Reinstated."); refresh(); },
    onError,
  });

  const withReason = useMutation({
    mutationFn: ({ kind, reason }) =>
      kind === "reject" ? rejectBusiness(id, reason) : suspendBusiness(id, reason),
    onSuccess: (_data, { kind }) => {
      toast.success(kind === "reject" ? "Application rejected." : "Business suspended.");
      setDialog(null);
      refresh();
    },
    onError,
  });

  // Documents need the login token, so they can't be a normal link.
  async function openDocument(document) {
    // Open the tab first (inside the click) so pop-up blockers allow it.
    const tab = window.open("", "_blank");

    try {
      const blob = await downloadDocument(document.id);
      const url = URL.createObjectURL(blob);

      if (tab) tab.location.href = url;
      else toast.error("Allow pop-ups for this site to view documents.");

      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      tab?.close();
      toast.error("Couldn’t open that document. It may be missing from storage.");
    }
  }

  function handleApprove() {
    if (
      business.documents.length === 0 &&
      !window.confirm("This business has no verification document. Approve anyway?")
    ) {
      return;
    }
    approve.mutate();
  }

  if (isLoading) return <p className="text-text-secondary">Loading…</p>;

  if (isError || !business) {
    return (
      <div>
        <p role="alert" className="text-error">Couldn’t load this business.</p>
        <Link to="/admin/businesses" className="mt-3 inline-block font-medium text-accent hover:underline">
          Back to the list
        </Link>
      </div>
    );
  }

  const location = business.locations[0];
  const hasPin = location?.latitude != null;
  const busy = approve.isPending || reinstate.isPending || withReason.isPending;

  return (
    <div className="space-y-6">
      <Link
        to="/admin/businesses"
        className="inline-flex items-center gap-1.5 text-sm text-text-secondary transition hover:text-accent"
      >
        <ArrowLeft size={16} aria-hidden="true" /> All businesses
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-text-dark sm:text-3xl">{business.name}</h1>
          <p className="mt-1 text-text-secondary">
            {typeLabel(business.business_type)} · {business.price_range} · sent {formatDate(business.created_at)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to={`/admin/businesses/${business.id}/edit`} className={secondaryButton}>
            <Pencil size={15} aria-hidden="true" />
            Edit listing
          </Link>
          <StatusBadge status={business.status} />
        </div>
      </div>

      {/* The decision */}
      <Panel title="Decision">
        {business.status_reason && (
          <p className="mb-4 rounded-xl bg-background px-4 py-3 text-sm text-text-dark">
            <span className="font-semibold">Last note to owner: </span>
            {business.status_reason}
            {business.reviewed_at && (
              <span className="text-text-secondary"> ({formatDate(business.reviewed_at)})</span>
            )}
          </p>
        )}

        {business.status === "PENDING" && (
          <>
            <p className="mb-4 text-sm text-text-secondary">
              Check the details and the verification document below, then decide. The owner is notified either way.
            </p>
            <div className="flex flex-wrap gap-3">
              <button type="button" disabled={busy} onClick={handleApprove} className={primaryButton}>
                <Check size={16} aria-hidden="true" />
                {approve.isPending ? "Approving…" : "Approve"}
              </button>
              <button type="button" disabled={busy} onClick={() => setDialog("reject")} className={secondaryButton}>
                Reject…
              </button>
            </div>
          </>
        )}

        {business.status === "APPROVED" && (
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" disabled={busy} onClick={() => setDialog("suspend")} className={secondaryButton}>
              Suspend…
            </button>
            <Link
              to={`/businesses/${business.id}`}
              className="text-sm font-medium text-accent hover:underline"
            >
              View public page
            </Link>
          </div>
        )}

        {business.status === "SUSPENDED" && (
          <button type="button" disabled={busy} onClick={() => reinstate.mutate()} className={primaryButton}>
            {reinstate.isPending ? "Reinstating…" : "Reinstate"}
          </button>
        )}

        {business.status === "REJECTED" && (
          <p className="text-sm text-text-secondary">
            Waiting for the owner to fix things and resubmit. Nothing to do for now.
          </p>
        )}
      </Panel>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Verification documents" description="Private. Only you and the owner can open these.">
          {business.documents.length === 0 ? (
            <p className="rounded-xl border border-dashed border-warning/60 bg-warning/10 px-4 py-6 text-center text-sm text-text-dark">
              No document uploaded yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {business.documents.map((document) => (
                <li key={document.id} className="flex items-center gap-3 rounded-xl border border-border bg-background px-4 py-3 text-sm">
                  <FileText size={16} className="shrink-0 text-accent" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{document.document_name}</span>
                  <span className="shrink-0 text-text-secondary">{formatDate(document.uploaded_at)}</span>
                  <button
                    type="button"
                    onClick={() => openDocument(document)}
                    className="shrink-0 font-semibold text-accent hover:underline"
                  >
                    View
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Owner">
          {business.owner ? (
            <dl className="grid gap-4 sm:grid-cols-2">
              <Field label="Name">{`${business.owner.first_name} ${business.owner.last_name}`.trim()}</Field>
              <Field label="Account email">{business.owner.email}</Field>
            </dl>
          ) : (
            <p className="text-sm leading-6 text-text-secondary">
              No owner account. This listing was created by LucenAte and you manage it. To hand it to a
              real owner later, set its <strong>owner</strong> in Django admin (and make sure that user’s
              role is “Business owner”).
            </p>
          )}
        </Panel>

        <Panel title="Business details">
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label="Contact number">{business.phone_number}</Field>
            <Field label="Contact email">{business.email}</Field>
            <Field label="Features">{business.features.join(", ")}</Field>
          </dl>
          <p className="mt-4 text-sm leading-6 text-text-secondary">{business.description}</p>
        </Panel>

        <Panel title="Location and hours">
          {location && (
            <p className="flex items-start gap-2 text-text-dark">
              <MapPin size={18} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
              {location.street_address}, {location.barangay}, {location.city}
            </p>
          )}
          <p className="mt-1 text-sm text-text-secondary">
            {hasPin
              ? `Map pin at ${Number(location.latitude).toFixed(5)}, ${Number(location.longitude).toFixed(5)}`
              : "No map pin yet."}
          </p>

          <ul className="mt-4 divide-y divide-border text-sm">
            {[...business.operating_hours]
              .sort((a, b) => a.day - b.day)
              .map((entry) => (
                <li key={entry.day} className="flex justify-between py-2">
                  <span className="text-text-secondary">{DAYS[entry.day]}</span>
                  <span className="text-text-dark">
                    {entry.is_closed ? "Closed" : `${to12Hour(entry.opening)} – ${to12Hour(entry.closing)}`}
                  </span>
                </li>
              ))}
            {business.operating_hours.length === 0 && (
              <li className="py-2 text-text-secondary">No opening hours set.</li>
            )}
          </ul>
        </Panel>
      </div>

      {business.images.length > 0 && (
        <Panel title="Photos">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {business.images.map((image) => (
              <li key={image.id} className="overflow-hidden rounded-xl border border-border">
                <img src={cardImage(image.url, 400)} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" />
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {dialog && (
        <ReasonDialog
          title={dialog === "reject" ? "Reject this application" : "Suspend this business"}
          description={
            dialog === "reject"
              ? "The owner will see this reason and can fix things and resubmit."
              : "The listing disappears from LucenAte until you reinstate it. The owner sees this reason."
          }
          confirmLabel={dialog === "reject" ? "Reject application" : "Suspend business"}
          busy={withReason.isPending}
          onConfirm={(reason) => withReason.mutate({ kind: dialog, reason })}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}

export default AdminBusinessDetail;
