const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

let refreshPromise = null;

const refreshAccessToken = async () => {
  if (!refreshPromise) {
    refreshPromise = fetch(`${BASE_URL}/api/auth/admin-refresh`, {
      method: "POST",
      credentials: "include",
    })
      .then((response) => response.ok)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};

const clearExpiredAdminSession = () => {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem("admin-auth-storage");

  if (
    window.location.pathname.startsWith("/admin") &&
    window.location.pathname !== "/admin/login"
  ) {
    window.location.replace("/admin/login");
  }
};

/**
 * @param {RequestInfo | URL} input
 * @param {RequestInit} [init]
 * @returns {Promise<Response>}
 */
const authFetch = async (input, init = {}) => {
  const requestInit = {
    ...init,
    credentials: "include",
  };

  let response = await fetch(input, requestInit);

  if (response.status !== 401) {
    return response;
  }

  const url = String(input);
  if (
    url.includes("/api/admin/login") ||
    url.includes("/api/auth/logout") ||
    url.includes("/api/auth/admin-refresh")
  ) {
    return response;
  }

  const refreshed = await refreshAccessToken();
  if (!refreshed) {
    clearExpiredAdminSession();
    return response;
  }

  response = await fetch(input, requestInit);
  if (response.status === 401) {
    clearExpiredAdminSession();
  }

  return response;
};

module.exports = { authFetch };
