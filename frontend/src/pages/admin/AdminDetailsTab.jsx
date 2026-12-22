import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import BusinessEditor from "../../components/forms/BusinessEditor";
import { useBusiness } from "../../components/dashboard/useBusiness";
import { updateAdminBusiness } from "../../api/admin";
import { flattenErrors } from "../../utils/auth";
import { editorStateFromBusiness } from "../../utils/businessForm";

function AdminDetailsForm({ business }) {
  const queryClient = useQueryClient();

  const save = useMutation({
    mutationFn: (payload) => updateAdminBusiness(business.id, payload),
    onSuccess: () => {
      toast.success("Changes saved.");
      queryClient.invalidateQueries({ queryKey: ["admin-business"] });
      queryClient.invalidateQueries({ queryKey: ["admin-businesses"] });
      queryClient.invalidateQueries({ queryKey: ["business"] }); // the public page
      queryClient.invalidateQueries({ queryKey: ["map-businesses"] });
    },
    onError: (error) =>
      toast.error(flattenErrors(error.response?.data)[0] || "Couldn’t save the changes. Try again."),
  });

  return (
    <BusinessEditor
      // The editor wants feature IDS; the admin view also provides the names.
      initial={editorStateFromBusiness({ ...business, features: business.feature_ids })}
      saving={save.isPending}
      contactOptional
      onSave={(payload) => save.mutate(payload)}
    />
  );
}

function AdminDetailsTab() {
  const { business } = useBusiness();

  // `key` remounts the form after each save so it starts from the saved data.
  return <AdminDetailsForm key={business.updated_at} business={business} />;
}

export default AdminDetailsTab;
