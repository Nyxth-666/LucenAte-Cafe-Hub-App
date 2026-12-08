import api from "./axios";

// ---- Favorites ----
export const getFavorites = async (page = 1) =>
  (await api.get("favorites/", { params: { page } })).data;

export const getFavoriteFor = async (businessId) =>
  (await api.get("favorites/", { params: { business: businessId } })).data;

export const addFavorite = async (businessId) =>
  (await api.post("favorites/", { business: businessId })).data;

export const removeFavorite = async (favoriteId) => {
  await api.delete(`favorites/${favoriteId}/`);
};

// ---- Check-ins ----
export const getVisits = async (page = 1) =>
  (await api.get("visits/", { params: { page } })).data;

export const checkIn = async (businessId, note = "") =>
  (await api.post(`visits/businesses/${businessId}/check-in/`, { note })).data;

export const deleteVisit = async (visitId) => {
  await api.delete(`visits/${visitId}/`);
};

// ---- Reviews ----
export const getMyReviews = async (params = {}) =>
  (await api.get("reviews/mine/", { params })).data;

export const createReview = async (businessId, payload) =>
  (await api.post(`reviews/businesses/${businessId}/`, payload)).data;

export const updateReview = async (reviewId, payload) =>
  (await api.patch(`reviews/${reviewId}/`, payload)).data;

export const deleteReview = async (reviewId) => {
  await api.delete(`reviews/${reviewId}/`);
};

// ---- Account ----
export const updateMe = async (payload) =>
  (await api.patch("accounts/me/", payload)).data;

export const changePassword = async (payload) =>
  (await api.post("accounts/change-password/", payload)).data;
