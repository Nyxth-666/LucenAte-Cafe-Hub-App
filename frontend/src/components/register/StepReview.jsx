import { FileText, X } from "lucide-react";

import DocumentDropzone from "../forms/DocumentDropzone";
import WizardButtons from "./WizardButtons";
import { typeLabel } from "../../constants/business";
import { summarizeHours } from "../../utils/businessForm";
import { formatFileSize } from "../../utils/validators";

function Summary({ title, onEdit, children }) {
  return (
    <div className="mt-6 first:mt-0">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-text-dark">{title}</h3>
        <button
          type="button"
          onClick={onEdit}
          className="text-sm font-medium text-accent hover:underline"
        >
          Edit
        </button>
      </div>
      <dl className="mt-3 grid gap-x-8 gap-y-4 sm:grid-cols-2">{children}</dl>
    </div>
  );
}

function Item({ label, children }) {
  return (
    <div>
      <dt className="text-sm text-text-secondary">{label}</dt>
      <dd className="font-semibold text-text-dark">{children}</dd>
    </div>
  );
}

function StepReview({
  ownerName,
  details,
  location,
  hours,
  file,
  onFileChange,
  confirmed,
  onConfirmedChange,
  errors,
  submitErrors,
  submitting,
  onEditDetails,
  onEditLocation,
  onBack,
  onSubmit,
  onCancel,
}) {
  return (
    <>
      <Summary title="Business details" onEdit={onEditDetails}>
        <Item label="Business name">{details.name}</Item>
        <Item label="Owner name">{ownerName}</Item>
        <Item label="Business type">
          {typeLabel(details.business_type)} · {details.price_range}
        </Item>
        <Item label="Contact">
          {details.phone_number} · {details.email}
        </Item>
      </Summary>

      <Summary title="Location and opening hours" onEdit={onEditLocation}>
        <Item label="Address">
          {location.street_address}, {location.barangay}, Lucena City
        </Item>
        <Item label="Hours">{summarizeHours(hours)}</Item>
      </Summary>

      <div className="mt-8">
        <h3 className="mb-3 font-bold text-text-dark">Verification documents</h3>

        <DocumentDropzone
          onSelect={onFileChange}
          disabled={submitting}
          error={errors.file}
        />

        {file && (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm">
            <span className="flex min-w-0 items-center gap-2 text-text-dark">
              <FileText size={16} className="shrink-0 text-accent" aria-hidden="true" />
              <span className="truncate">{file.name}</span>
              <span className="shrink-0 text-text-secondary">· {formatFileSize(file.size)}</span>
            </span>

            <button
              type="button"
              onClick={() => onFileChange(null)}
              disabled={submitting}
              aria-label="Remove file"
              className="rounded p-1 text-text-secondary hover:text-error"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <p className="mt-4 rounded-xl border border-border bg-background px-4 py-3 text-sm text-text-secondary">
          Your listing stays hidden until an admin approves it. Documents are only seen by admins.
        </p>
      </div>

      <div className="mt-6">
        <label className="flex items-start gap-3 text-sm text-text-secondary">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(event) => onConfirmedChange(event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
          />
          <span>I confirm I’m authorized to register this business and the information is accurate</span>
        </label>
        {errors.confirmed && (
          <p role="alert" className="mt-1.5 text-xs text-error">
            {errors.confirmed}
          </p>
        )}
      </div>

      {submitErrors.length > 0 && (
        <div role="alert" className="mt-6 rounded-xl border border-error/40 bg-error/10 px-4 py-3 text-sm text-error">
          <p className="font-medium">We couldn’t submit your application:</p>
          <ul className="mt-1 list-disc pl-5">
            {submitErrors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      )}

      <WizardButtons
        onCancel={onCancel}
        onBack={onBack}
        onNext={onSubmit}
        nextLabel={submitting ? "Submitting…" : "Submit application"}
        busy={submitting}
      />
    </>
  );
}

export default StepReview;
