import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import toast from "react-hot-toast";

import Panel from "../../components/dashboard/Panel";
import { useBusiness } from "../../components/dashboard/useBusiness";
import BusinessEditor from "../../components/forms/BusinessEditor";
import DocumentDropzone from "../../components/forms/DocumentDropzone";
import { updateMyBusiness, uploadVerificationDocument } from "../../api/owner";
import { flattenErrors } from "../../utils/auth";
import { editorStateFromBusiness } from "../../utils/businessForm";
import { formatDate } from "../../utils/time";

function BusinessInfoForm({ business }) {
  const queryClient = useQueryClient();

  const save = useMutation({
    mutationFn: (payload) => updateMyBusiness(business.id, payload),
    onSuccess: () => {
      toast.success("Changes saved.");
      queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
    },
    onError: (error) =>
      toast.error(
        flattenErrors(error.response?.data)[0] || "Couldn’t save your changes. Try again.",
      ),
  });

  return (
    <BusinessEditor
      initial={editorStateFromBusiness(business)}
      saving={save.isPending}
      onSave={(payload) => save.mutate(payload)}
    />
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
