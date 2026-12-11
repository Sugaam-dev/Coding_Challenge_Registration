const API_BASE: string = (() => {
  const v = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!v) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not configured in .env.local");
  }
  return v;
})();

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
  return match ? decodeURIComponent(match[2]) : null;
}

let csrfPromise: Promise<string | null> | null = null;

async function ensureCSRFToken(force = false): Promise<string | null> {
  if (!force) {
    const existing = getCookie("pmrg_csrf_token");
    if (existing) return existing;
  }

  if (!csrfPromise) {
    csrfPromise = fetch(`${API_BASE}/auth/csrf`, {
      method: "GET",
      credentials: "include",
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const json = await res.json();
        return json?.data?.csrf_token || getCookie("pmrg_csrf_token");
      })
      .catch(() => null)
      .finally(() => {
        csrfPromise = null;
      });
  }
  return csrfPromise;
}

// Single-flight refresh lock prevents concurrent 401 calls from triggering multiple rotations.
let participantRefreshPromise: Promise<boolean> | null = null;
let adminRefreshPromise: Promise<boolean> | null = null;

async function refreshSession(isAdmin: boolean): Promise<boolean> {
  const active = isAdmin ? adminRefreshPromise : participantRefreshPromise;
  if (active) return active;

  const runner = (async () => {
    const csrf = await ensureCSRFToken();
    const path = isAdmin ? "/admin/auth/refresh" : "/auth/refresh";
    let res = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      credentials: "include",
      headers: csrf ? { "X-CSRF-Token": csrf } : {},
    });
    if (res.status === 403) {
      const freshCsrf = await ensureCSRFToken(true);
      res = await fetch(`${API_BASE}${path}`, {
        method: "POST",
        credentials: "include",
        headers: freshCsrf ? { "X-CSRF-Token": freshCsrf } : {},
      });
    }
    return res.ok;
  })()
    .catch(() => false)
    .finally(() => {
      if (isAdmin) adminRefreshPromise = null;
      else participantRefreshPromise = null;
    });

  if (isAdmin) adminRefreshPromise = runner;
  else participantRefreshPromise = runner;
  return runner;
}

async function fetchWithTimeout(input: RequestInfo | URL, init: RequestInit, timeoutMs = 30000): Promise<Response> {
  const controller = new AbortController();
  const externalSignal = init.signal;
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (err) {
    if ((err as Error)?.name === "AbortError") {
      throw new ApiError(408, "REQUEST_TIMEOUT", "Request timed out. Please try again.");
    }
    throw new ApiError(0, "NETWORK_ERROR", "Unable to reach the server. Please check your internet connection and try again.");
  } finally {
    clearTimeout(timer);
    if (externalSignal) externalSignal.removeEventListener("abort", onExternalAbort);
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { isAdmin?: boolean; skipRefresh?: boolean } = {}
): Promise<T> {
  const { isAdmin = false, skipRefresh = false, headers: customHeaders, ...rest } = options;
  const method = (rest.method || "GET").toUpperCase();
  const isMutating = ["POST", "PUT", "PATCH", "DELETE"].includes(method);

  const headers: Record<string, string> = {
    ...(rest.body ? { "Content-Type": "application/json" } : {}),
    ...(customHeaders as Record<string, string>),
  };

  if (isMutating) {
    const csrf = await ensureCSRFToken();
    if (csrf) {
      headers["X-CSRF-Token"] = csrf;
    }
  }

  let res = await fetchWithTimeout(`${API_BASE}${path}`, {
    ...rest,
    method,
    headers,
    credentials: "include",
  });

  if (isMutating && res.status === 403) {
    const freshCsrf = await ensureCSRFToken(true);
    if (freshCsrf) {
      headers["X-CSRF-Token"] = freshCsrf;
      res = await fetchWithTimeout(`${API_BASE}${path}`, {
        ...rest,
        method,
        headers,
        credentials: "include",
      });
    }
  }

  if (res.status === 401 && !skipRefresh && !path.includes("/auth/refresh")) {
    const refreshed = await refreshSession(isAdmin);
    if (refreshed) {
      const csrf = isMutating ? await ensureCSRFToken() : null;
      if (csrf) headers["X-CSRF-Token"] = csrf;
      res = await fetchWithTimeout(`${API_BASE}${path}`, {
        ...rest,
        method,
        headers,
        credentials: "include",
      });
    }
  }

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 429) {
      const retryAfter = res.headers.get("Retry-After");
      const fallbackMsg = retryAfter
        ? `Too many requests. Please wait ${retryAfter} seconds and try again.`
        : "Too many requests. Please slow down and try again shortly.";
      throw new ApiError(429, json?.error?.code || "RATE_LIMITED", json?.error?.message || fallbackMsg, json?.error?.details);
    }
    if (res.status === 413) {
      throw new ApiError(413, json?.error?.code || "PAYLOAD_TOO_LARGE", json?.error?.message || "Submitted data is too large.", json?.error?.details);
    }
    throw new ApiError(
      res.status,
      json?.error?.code || "REQUEST_FAILED",
      json?.error?.message || `Request failed with status ${res.status}`,
      json?.error?.details
    );
  }

  return json?.data as T;
}

export async function downloadProtectedFile(path: string, fallbackFilename: string, isAdmin = false): Promise<void> {
  let res = await fetchWithTimeout(`${API_BASE}${path}`, {
    method: "GET",
    credentials: "include",
  });
  if (res.status === 401) {
    const refreshed = await refreshSession(isAdmin);
    if (refreshed) {
      res = await fetchWithTimeout(`${API_BASE}${path}`, {
        method: "GET",
        credentials: "include",
      });
    }
  }
  if (!res.ok) {
    const json = await res.json().catch(() => null);
    throw new ApiError(
      res.status,
      json?.error?.code || "DOWNLOAD_FAILED",
      json?.error?.message || `Download failed with status ${res.status}`
    );
  }
  const blob = await res.blob();
  const disp = res.headers.get("Content-Disposition") || "";
  const match = disp.match(/filename="?([^";]+)"?/i);
  const filename = match?.[1] || fallbackFilename;
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export function getApiBaseUrl(): string {
  return API_BASE;
}
