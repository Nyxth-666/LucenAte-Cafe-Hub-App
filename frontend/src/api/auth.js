import api from "./axios";

export const loginRequest = async (email, password) => {
  const response = await api.post("accounts/token/", { email, password });
  return response.data;
};

export const logoutRequest = async (email, password) => {
  const response = await api.post("accounts/token/", { email, password });
  return response.data;
};

export const registerUser = async (payload) => {
  const response = await api.post("accounts/register/", payload);
  return response.data;
};

export const registerBusinessOwner = async (payload) => {
  const response = await api.post("accounts/register/business-owner/", payload);
  return response.data;
};

export const getMe = async () => {
  const response = await api.get("accounts/me/");
  return response.data;
};
