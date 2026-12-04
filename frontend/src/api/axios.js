import axios from "axios";

export const ACCESS_KEY = "lucenate_access_token";
export const REFRESH_KEY = "lucenate_refresh_token";

const baseURL = import.meta.env.VITE_API_BASE_URL;

const api = axios.create({ baseURL });

// Endpoints that must never carry (or trigger a refresh of) a token.
const isAuthUrl = (url = "") =>
  url.includes("accounts/token/") || url.includes("accounts/register");

export function saveTokens({ access, refresh }) {
  if (access) localStorage.setItem(ACCESS_KEY, access);
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export const getAccessToken = () => localStorage.getItem(ACCESS_KEY);

api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();

    if (token && !isAuthUrl(config.url)) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// One refresh at a time, even if several requests fail together.
let refreshPromise = null;

function refreshAccessToken() {
  const refresh = localStorage.getItem(REFRESH_KEY);

  if (!refresh) return Promise.reject(new Error("No refresh token"));

  if (!refreshPromise) {
    // Plain axios: this call must not go through our interceptors.
    refreshPromise = axios
      .post(`${baseURL.replace(/\/+$/, "")}/accounts/token/refresh/`, { refresh })
      .then((response) => {
        saveTokens({
          access: response.data.access,
          refresh: response.data.refresh, // only sent if rotation is on
        });
        return response.data.access;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    if (
      error.response?.status !== 401 ||
      !original ||
      original._retried ||
      isAuthUrl(original.url)
    ) {
      return Promise.reject(error);
    }

    original._retried = true;

    try {
      const access = await refreshAccessToken();
      original.headers.Authorization = `Bearer ${access}`;
      return api(original);
    } catch {
      // Session is really over. Tell the app, then retry once without a
      // token so public pages (Explore, Home) keep working.
      clearTokens();
      window.dispatchEvent(new Event("lucenate:logout"));
      delete original.headers.Authorization;
      return api(original);
    }
  },
);

export default api;
