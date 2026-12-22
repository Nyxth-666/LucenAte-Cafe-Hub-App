import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";

import BusinessEditor from "../../components/forms/BusinessEditor";
import { createAdminBusiness } from "../../api/admin";
import { flattenErrors } from "../../utils/auth";
import { emptyEditorState } from "../../utils/businessForm";

function AdminBusinessNew() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const create = useMutation({
    mutationFn: createAdminBusiness,
    onSuccess: (business) => {
      toast.success("Listing created and live. Now add its menu and photos.");
      queryClient.invalidateQueries({ queryKey: ["admin-businesses"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      navigate(`/admin/businesses/${business.id}/edit/menu`);
    },
    onError: (error) =>
      toast.error(flattenErrors(error.response?.data)[0] || "Couldn’t create the listing. Try again."),
  });

  return (
    <div className="space-y-6">
      <Link
        to="/admin/businesses"
        className="inline-flex items-center gap-1.5 text-sm text-text-secondary transition hover:text-accent"
      >
        <ArrowLeft size={16} aria-hidden="true" /> All businesses
      </Link>

      <div>
        <h1 className="font-display text-2xl font-bold text-text-dark sm:text-3xl">New business</h1>
        <p className="mt-1 max-w-2xl text-text-secondary">
          Create a listing for a place that doesn’t have an account. It goes live right away and is
          shown as “Listed by LucenAte”. You’ll add the menu and photos next.
        </p>
      </div>

      <BusinessEditor
        initial={emptyEditorState()}
        alwaysEnabled
        contactOptional
        submitLabel="Create listing"
        saving={create.isPending}
        onSave={(payload) => create.mutate(payload)}
      />
    </div>
  );
}

export default AdminBusinessNew;
