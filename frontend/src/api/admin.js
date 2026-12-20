import api from "./axios";

export const getAdminStats = async () => (await api.get("businesses/admin/stats/")).data;

export const getAdminBusinesses = async (params = {}) =>
  (await api.get("businesses/admin/businesses/", { params })).data;

export const getAdminBusiness = async (id) =>
  (await api.get(`businesses/admin/businesses/${id}/`)).data;

export const approveBusiness = async (id) =>
  (await api.post(`businesses/${id}/approve/`)).data;

export const rejectBusiness = async (id, reason) =>
  (await api.post(`businesses/${id}/reject/`, { reason })).data;

export const suspendBusiness = async (id, reason) =>
  (await api.post(`businesses/${id}/suspend/`, { reason })).data;

export const reinstateBusiness = async (id) =>
  (await api.post(`businesses/${id}/reinstate/`)).data;

// Documents are private, so they can't be opened with a plain link:
// the request must carry the login token. We fetch the file as a blob.
export const downloadDocument = async (documentId) => {
  const response = await api.get(`businesses/documents/${documentId}/download/`, {
    responseType: "blob",
  });
  return response.data;
};

// Admin-managed listings: businesses with no owner account.
export const createAdminBusiness = async (payload) =>
  (await api.post("businesses/admin/businesses/", payload)).data;

export const updateAdminBusiness = async (id, payload) =>
  (await api.patch(`businesses/admin/businesses/${id}/`, payload)).data;
