
import api from "./axios";

export const getBusinesses = async (params = {}) => {
  const response = await api.get("/discovery/businesses/", {
    params,
  });

  return response.data;
};
