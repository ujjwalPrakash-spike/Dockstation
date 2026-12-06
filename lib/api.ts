export type ApiErrorCode =
  | "unauthorized"
  | "throttled"
  | "backend_unavailable"
  | "unknown";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: ApiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface AuthSessionResponse {
  authenticated: boolean;
  session: {
    id: string;
    deviceLabel: string | null;
    createdAt?: string;
    expiresAt: string;
    lastSeenAt?: string;
  };
}

export interface CeHomeResponse {
  currentChapter: {
    id: string;
    code: string;
    title: string;
    subject: string;
    approvedDeadline: string | null;
    nextAction: string;
    manualConfidence: number | null;
  } | null;
  levels: Array<{
    level: string;
    label: string;
    status: string;
    basis: string;
    progressPercent: number | null;
  }>;
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      ...init,
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(
      503,
      "backend_unavailable",
      "Cannot reach Dockstation backend.",
    );
  }

  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { message?: string };
      if (data.message) msg = data.message;
    } catch {
      // ignore non-JSON error body
    }

    const code: ApiErrorCode =
      res.status === 401
        ? "unauthorized"
        : res.status === 429
          ? "throttled"
          : res.status === 503
            ? "backend_unavailable"
            : "unknown";
    throw new ApiError(res.status, code, msg);
  }

  return (await res.json()) as T;
}

export function getAuthMe(): Promise<AuthSessionResponse> {
  return apiFetch<AuthSessionResponse>("/auth/me");
}

export function loginWithPassword(
  password: string,
): Promise<AuthSessionResponse> {
  return apiFetch<AuthSessionResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ password }),
  });
}

export function logoutSession(): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>("/auth/logout", {
    method: "POST",
  });
}

export function getCeHome(): Promise<CeHomeResponse> {
  return apiFetch<CeHomeResponse>("/ce/home");
}
