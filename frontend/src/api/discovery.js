import api from "./axios";

export const getBusinesses = async (params = {}) => {
  const response = await api.get("/discovery/businesses/", {
    params,
  });

  return response.data;
};

export const getBusinessById = async (id) => {
  const response = await api.get(`/discovery/businesses/${id}/`);

  return response.data;
};
