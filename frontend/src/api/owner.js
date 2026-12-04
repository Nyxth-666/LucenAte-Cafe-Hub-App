import api from "./axios";

export const getMyBusinesses = async () => {
  const response = await api.get("businesses/mine/");
  return response.data;
};

export const updateMyBusiness = async (id, payload) => {
  const response = await api.patch(`businesses/mine/${id}/`, payload);
  return response.data;
};

export const resubmitBusiness = async (id) => {
  const response = await api.post(`businesses/${id}/resubmit/`);
  return response.data;
};

export const uploadVerificationDocument = async (id, file) => {
  const formData = new FormData();
  formData.append("document", file);

  const response = await api.post(
    `businesses/${id}/documents/upload/`,
    formData,
  );
  return response.data;
};

export const getFeatures = async () => {
  const response = await api.get("businesses/features/");
  return response.data;
};

export const getMenu = async (businessId) => {
  const response = await api.get(`menus/businesses/${businessId}/`);
  return Array.isArray(response.data) ? response.data : response.data.results;
};

export const createMenuItem = async (businessId, payload) => {
  const response = await api.post(`menus/businesses/${businessId}/`, payload);
  return response.data;
};

export const updateMenuItem = async (itemId, payload) => {
  const response = await api.patch(`menus/${itemId}/`, payload);
  return response.data;
};

export const deleteMenuItem = async (itemId) => {
  await api.delete(`menus/${itemId}/`);
};

export const getBusinessReviews = async (businessId, page = 1) => {
  const response = await api.get(`reviews/businesses/${businessId}/`, {
    params: { page },
  });
  return response.data;
};
