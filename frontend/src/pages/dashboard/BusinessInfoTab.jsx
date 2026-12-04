import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import toast from "react-hot-toast";

import Panel from "../../components/dashboard/Panel";
import { useBusiness } from "../../components/dashboard/useBusiness";
import BusinessDetailsFields from "../../components/forms/BusinessDetailsFields";
import LocationFields from "../../components/forms/LocationFields";
import HoursEditor from "../../components/forms/HoursEditor";
import DocumentDropzone from "../../components/forms/DocumentDropzone";
import { primaryButton } from "../../components/forms/styles";
import {
  getFeatures,
  updateMyBusiness,
  uploadVerificationDocument,
} from "../../api/owner";
import { flattenErrors } from "../../utils/auth";
import {
  detailsToPayload,
  hoursFromApi,
  hoursToPayload,
  locationFromApi,
  locationToPayload,
  validateDetails,
  validateHours,
  validateLocation,
} from "../../utils/businessForm";
import { formatDate } from "../../utils/time";

function detailsFromBusiness(business) {
  return {
    name: business.name,
    business_type: business.business_type,
    price_range: business.price_range,
    phone_number: business.phone_number,
    email: business.email,
    description: business.description,
    features: business.features,
  };
}

function buildPayload(details, location, hours) {
  return {
    ...detailsToPayload(details),
    operating_hours: hoursToPayload(hours),
    location: locationToPayload(location),
  };
}

function BusinessInfoForm({ business }) {
  const queryClient = useQueryClient();

  const [details, setDetails] = useState(() => detailsFromBusiness(business));
  const [location, setLocation] = useState(() => locationFromApi(business.locations));
  const [hours, setHours] = useState(() => hoursFromApi(business.operating_hours));

  const [detailErrors, setDetailErrors] = useState({});
  const [locationErrors, setLocationErrors] = useState({});
  const [hoursErrors, setHoursErrors] = useState({});

  const features = useQuery({ queryKey: ["features"], queryFn: getFeatures });

  const initialPayload = JSON.stringify(
    buildPayload(
      detailsFromBusiness(business),
      locationFromApi(business.locations),
      hoursFromApi(business.operating_hours),
    ),
  );
  const dirty = JSON.stringify(buildPayload(details, location, hours)) !== initialPayload;

  const save = useMutation({
    mutationFn: () => updateMyBusiness(business.id, buildPayload(details, location, hours)),
    onSuccess: () => {
      toast.success("Changes saved.");
      queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
    },
    onError: (error) =>
      toast.error(
        flattenErrors(error.response?.data)[0] || "Couldn’t save your changes. Try again.",
      ),
  });

  function handleSave(event) {
    event.preventDefault();

    const dErrors = validateDetails(details);
    const lErrors = validateLocation(location);
    const hErrors = validateHours(hours);
    setDetailErrors(dErrors);
    setLocationErrors(lErrors);
    setHoursErrors(hErrors);

    if (Object.keys({ ...dErrors, ...lErrors, ...hErrors }).length) {
      toast.error("Fix the highlighted fields first.");
      return;
    }

    save.mutate();
  }

  return (
    <form onSubmit={handleSave} noValidate className="space-y-6">
      <Panel title="Business details">
        <BusinessDetailsFields
          values={details}
          errors={detailErrors}
          onChange={(patch) => setDetails((current) => ({ ...current, ...patch }))}
          featureOptions={features.data ?? []}
          featuresLoading={features.isLoading}
          featuresFailed={features.isError}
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

      <div className="sticky bottom-0 -mx-1 flex items-center justify-end gap-3 border-t border-border bg-background/95 px-1 py-4 backdrop-blur">
        {dirty && <span className="text-sm text-text-secondary">You have unsaved changes.</span>}
        <button type="submit" disabled={!dirty || save.isPending} className={primaryButton}>
          {save.isPending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

function DocumentsPanel({ business }) {
  const queryClient = useQueryClient();

  const upload = useMutation({
    mutationFn: (file) => uploadVerificationDocument(business.id, file),
    onSuccess: () => {
      toast.success("Document uploaded.");
      queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
    },
    onError: (error) =>
      toast.error(flattenErrors(error.response?.data)[0] || "Upload failed. Try again."),
  });

  return (
    <Panel
      id="documents"
      title="Verification documents"
      description="Only admins can see these. Business permit, DTI/SEC registration, or barangay clearance."
    >
      {business.documents.length > 0 && (
        <ul className="mb-4 space-y-2">
          {business.documents.map((doc) => (
            <li
              key={doc.id}
              className="flex items-center gap-3 rounded-xl border border-border bg-background px-4 py-3 text-sm"
            >
              <FileText size={16} className="shrink-0 text-accent" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-text-dark">{doc.document_name}</span>
              <span className="shrink-0 text-text-secondary">{formatDate(doc.uploaded_at)}</span>
            </li>
          ))}
        </ul>
      )}

      <DocumentDropzone onSelect={(file) => upload.mutate(file)} disabled={upload.isPending} />
      {upload.isPending && <p className="mt-2 text-sm text-text-secondary">Uploading…</p>}
    </Panel>
  );
}

function BusinessInfoTab() {
  const { business } = useBusiness();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-text-dark sm:text-3xl">
          Business info
        </h1>
        <p className="mt-1 text-text-secondary">
          Keep this accurate. It’s what visitors see on your public page.
        </p>
      </div>

      <BusinessInfoForm key={business.updated_at} business={business} />
      <DocumentsPanel business={business} />
    </div>
  );
}

export default BusinessInfoTab;
