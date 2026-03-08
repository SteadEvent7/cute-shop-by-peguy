let csrfTokenCache: string | null = null;

async function getCsrfToken(): Promise<string> {
  if (csrfTokenCache) {
    return csrfTokenCache;
  }

  const res = await fetch("/api/security/csrf", {
    method: "GET",
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error("Impossible de récupérer le token CSRF");
  }

  const data = await res.json();
  if (!data?.csrfToken || typeof data.csrfToken !== "string") {
    throw new Error("Token CSRF invalide");
  }

  csrfTokenCache = data.csrfToken;
  return data.csrfToken;
}

export async function csrfFetch(input: RequestInfo | URL, init?: RequestInit) {
  const method = (init?.method || "GET").toUpperCase();
  const headers = new Headers(init?.headers);

  const isUnsafe = !["GET", "HEAD", "OPTIONS"].includes(method);

  if (isUnsafe) {
    const csrfToken = await getCsrfToken();
    headers.set("x-csrf-token", csrfToken);
  }

  return fetch(input, {
    ...init,
    headers,
    credentials: "include",
  });
}
