import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";

import Panel from "../dashboard/Panel";
import BusinessDetailsFields from "./BusinessDetailsFields";
import HoursEditor from "./HoursEditor";
import LocationFields from "./LocationFields";
import { primaryButton } from "./styles";
import { getFeatures } from "../../api/owner";
import {
  editorPayload,
  validateDetails,
  validateHours,
  validateLocation,
} from "../../utils/businessForm";

// Details + location + opening hours, with validation and a Save bar.
// Used by the owner dashboard, and by admins to create or edit listings.
//
//   initial      { details, location, hours }  (see utils/businessForm.js)
//   onSave       called with the request body once everything is valid
//   saving       true while the request is running
//   alwaysEnabled  true for "create": there is nothing to compare against
//   contactOptional  true for admins: phone and email may be left empty
//
// The parent remounts this (via `key`) after a save so `initial` is reset.
function BusinessEditor({
  initial,
  onSave,
  saving = false,
  submitLabel = "Save changes",
  alwaysEnabled = false,
  contactOptional = false,
}) {
  const [details, setDetails] = useState(initial.details);
  const [location, setLocation] = useState(initial.location);
  const [hours, setHours] = useState(initial.hours);

  const [detailErrors, setDetailErrors] = useState({});
  const [locationErrors, setLocationErrors] = useState({});
  const [hoursErrors, setHoursErrors] = useState({});

  const features = useQuery({ queryKey: ["features"], queryFn: getFeatures });

  const dirty =
    JSON.stringify(editorPayload({ details, location, hours })) !==
    JSON.stringify(editorPayload(initial));

  function handleSubmit(event) {
    event.preventDefault();

    const dErrors = validateDetails(details, { contactOptional });
    const lErrors = validateLocation(location);
    const hErrors = validateHours(hours);
    setDetailErrors(dErrors);
    setLocationErrors(lErrors);
    setHoursErrors(hErrors);

    if (Object.keys({ ...dErrors, ...lErrors, ...hErrors }).length) {
      toast.error("Fix the highlighted fields first.");
      return;
    }

    onSave(editorPayload({ details, location, hours }));
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <Panel title="Business details">
        <BusinessDetailsFields
          values={details}
          errors={detailErrors}
          onChange={(patch) => setDetails((current) => ({ ...current, ...patch }))}
          featureOptions={features.data ?? []}
          featuresLoading={features.isLoading}
          featuresFailed={features.isError}
          contactOptional={contactOptional}
        />
      </Panel>

      <Panel title="Location">
        <LocationFields
          values={location}
          errors={locationErrors}
          onChange={(patch) => setLocation((current) => ({ ...current, ...patch }))}
        />
      </Panel>

      <Panel title="Opening hours">
        <HoursEditor hours={hours} errors={hoursErrors} onChange={setHours} />
      </Panel>

      {/* Sticks to the bottom so Save is always reachable on long forms */}
      <div className="sticky bottom-0 -mx-1 flex items-center justify-end gap-3 border-t border-border bg-background/95 px-1 py-4 backdrop-blur">
        {dirty && !alwaysEnabled && (
          <span className="text-sm text-text-secondary">You have unsaved changes.</span>
        )}
        <button
          type="submit"
          disabled={(!dirty && !alwaysEnabled) || saving}
          className={primaryButton}
        >
          {saving ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

export default BusinessEditor;
