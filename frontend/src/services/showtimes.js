const API_URL =
  (import.meta.env.VITE_API_URL || "").replace(/\/$/, "") ||
  ((import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "")
    ? `${(import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "")}/api`
    : "/api");

const RETRYABLE_STATUSES = new Set([408, 502, 503, 504]);
const RETRY_DELAY_MS = 1500;

async function parseResponse(res) {
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const err = new Error(data?.message || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }

  return data;
}

function waitWithSignal(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };

    const timer = setTimeout(() => {
      if (signal) signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    if (signal) {
      signal.addEventListener("abort", onAbort, { once: true });
    }
  });
}

async function fetchWithRetry(url, options = {}) {
  const { signal, ...fetchOptions } = options;

  try {
    const res = await fetch(url, { ...fetchOptions, signal });
    if (RETRYABLE_STATUSES.has(res.status)) {
      const retryErr = new Error(`Transient error (${res.status})`);
      retryErr.status = res.status;
      retryErr.retryable = true;
      throw retryErr;
    }
    return parseResponse(res);
  } catch (err) {
    if (signal?.aborted || err?.name === "AbortError") {
      throw err;
    }

    const isTransient =
      err?.retryable ||
      err instanceof TypeError ||
      RETRYABLE_STATUSES.has(err?.status);

    if (!isTransient) {
      throw err;
    }

    await waitWithSignal(RETRY_DELAY_MS, signal);
    const retryRes = await fetch(url, { ...fetchOptions, signal });
    return parseResponse(retryRes);
  }
}

export async function getShowtimes(params = {}, options = {}) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, value);
    }
  });

  const query = searchParams.toString();
  return fetchWithRetry(`${API_URL}/showtimes${query ? `?${query}` : ""}`, {
    signal: options.signal,
  });
}

export async function getShowtimeSeats(showtimeId, options = {}) {
  return fetchWithRetry(`${API_URL}/showtimes/${showtimeId}/seats`, {
    signal: options.signal,
  });
}

export async function generateShowtimes(payload = {}, options = {}) {
  const res = await fetch(`${API_URL}/showtimes/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: options.signal,
  });

  return parseResponse(res);
}

export async function getCinemas() {
  const res = await fetch(`${API_URL}/cinemas`);
  return parseResponse(res);
}

export async function getCinemaRooms(cinemaId) {
  const res = await fetch(`${API_URL}/cinemas/${cinemaId}/rooms`);
  return parseResponse(res);
}
