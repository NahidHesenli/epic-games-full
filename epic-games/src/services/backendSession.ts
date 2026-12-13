import type { CookieSessionResponse, User } from "../types/auth";

const API_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");
const REMEMBER_KEY = "epic-games-remember-session";
const REFRESH_LOCK_KEY = "epic-games-refresh-lock";
const tabId = crypto.randomUUID();
const sessionChannel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("epic-games-auth");

let session: CookieSessionResponse | null = null;
let version = 0;
let pendingRefresh: { version: number; promise: Promise<boolean> } | null = null;
let loggingOut = false;
let sessionClearedHandler: (() => void) | undefined;

export function setSessionClearedHandler(handler: () => void) {
  sessionClearedHandler = handler;
}

export function getAccessToken() {
  return session?.accessToken ?? null;
}

export function getSessionVersion() {
  return version;
}

export function clearBackendSession(notifyOtherTabs = true, clearRemember = true) {
  version++;
  session = null;
  pendingRefresh = null;
  if (clearRemember) localStorage.removeItem(REMEMBER_KEY);
  sessionClearedHandler?.();
  if (notifyOtherTabs) sessionChannel?.postMessage("logout");
}

sessionChannel?.addEventListener("message", (event) => {
  clearBackendSession(false, event.data !== "login");
});

const delay = (milliseconds: number) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

async function withSessionLock<T>(operation: () => Promise<T>): Promise<T> {
  if (navigator.locks) {
    return navigator.locks.request("epic-games-auth-refresh", operation);
  }

  const deadline = Date.now() + 16000;
  while (Date.now() < deadline) {
    const now = Date.now();
    const current = JSON.parse(localStorage.getItem(REFRESH_LOCK_KEY) ?? "null") as { owner?: string; expires?: number } | null;
    if (!current?.expires || current.expires <= now || current.owner === tabId) {
      localStorage.setItem(REFRESH_LOCK_KEY, JSON.stringify({ owner: tabId, expires: now + 16000 }));
      const acquired = JSON.parse(localStorage.getItem(REFRESH_LOCK_KEY) ?? "null") as { owner?: string } | null;
      if (acquired?.owner === tabId) {
        try {
          return await operation();
        } finally {
          const latest = JSON.parse(localStorage.getItem(REFRESH_LOCK_KEY) ?? "null") as { owner?: string } | null;
          if (latest?.owner === tabId) localStorage.removeItem(REFRESH_LOCK_KEY);
        }
      }
    }
    await delay(100 + Math.random() * 150);
  }
  throw new Error("Session refresh timed out.");
}

function rememberPreference() {
  return localStorage.getItem(REMEMBER_KEY) === "true";
}

async function postAuth<T>(endpoint: string, body: unknown): Promise<T> {
  const response = await fetch(`${API_URL}/auth/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-CSRF-Protection": "1" },
    body: JSON.stringify(body),
    credentials: "include",
    cache: "no-store",
    signal: AbortSignal.timeout(15000)
  });

  const data = response.status === 204 ? undefined : await response.json().catch(() => null);

  if (!response.ok) {
    const errors = data?.errors;
    const message = Array.isArray(errors) ? errors.join(" ") : (data?.message ?? data?.detail ?? data?.title ?? `Request failed (${response.status}).`);
    throw new Error(message);
  }

  return data as T;
}

export async function loginBackend(email: string, password: string, rememberMe: boolean): Promise<User> {
  if (session || loggingOut) {
    throw new Error("Sign out of the current session first.");
  }

  const currentVersion = ++version;
  const result = await withSessionLock(() =>
    postAuth<CookieSessionResponse>("login", {
      email: email.trim(),
      password,
      rememberMe,
      useCookie: true
    })
  );
  if (currentVersion !== version) throw new Error("Login was cancelled.");

  session = result;
  sessionChannel?.postMessage("login");
  if (rememberMe) localStorage.setItem(REMEMBER_KEY, "true");
  else localStorage.removeItem(REMEMBER_KEY);
  return result.user;
}

export async function restoreBackendSession(): Promise<User | null> {
  if (session || loggingOut) return session?.user ?? null;
  const currentVersion = ++version;
  try {
    const result = await withSessionLock(() =>
      postAuth<CookieSessionResponse>("refresh", {
        rememberMe: rememberPreference()
      })
    );
    if (currentVersion !== version) return null;
    session = result;
    return result.user;
  } catch {
    if (currentVersion === version) {
      session = null;
      localStorage.removeItem(REMEMBER_KEY);
    }
    return null;
  }
}

export async function refreshBackendSession(previousAccessToken: string, expectedVersion: number): Promise<boolean> {
  if (loggingOut || !session || version !== expectedVersion) return false;
  if (session.accessToken !== previousAccessToken) return true;
  if (pendingRefresh?.version === version) return pendingRefresh.promise;

  const currentVersion = version;
  const promise = (async () => {
    try {
      const result = await withSessionLock(() =>
        postAuth<CookieSessionResponse>("refresh", {
          rememberMe: rememberPreference()
        })
      );
      if (currentVersion !== version) return false;
      session = result;
      return true;
    } catch {
      if (currentVersion === version) clearBackendSession();
      return false;
    }
  })();

  pendingRefresh = { version: currentVersion, promise };
  try {
    return await promise;
  } finally {
    if (pendingRefresh?.promise === promise) pendingRefresh = null;
  }
}

export async function logoutBackend(): Promise<void> {
  if (loggingOut) return;
  loggingOut = true;
  try {
    if (pendingRefresh?.version === version) await pendingRefresh.promise;
    await withSessionLock(async () => {
      await postAuth<void>("logout", {});
      clearBackendSession();
    });
  } finally {
    loggingOut = false;
  }
}

export async function registerBackend(request: { displayName: string; email: string; password: string; confirmPassword: string }): Promise<void> {
  await postAuth<void>("register", request);
}

export async function forgotPasswordBackend(email: string): Promise<void> {
  await postAuth<void>("forgot-password", { email: email.trim() });
}

export async function resendConfirmationBackend(email: string): Promise<void> {
  await postAuth<void>("resend-confirmation", { email: email.trim() });
}

export async function confirmEmailBackend(email: string, token: string) {
  await postAuth<void>("confirm-email", { email: email.trim(), token });
}

export async function resetPasswordBackend(request: { email: string; token: string; newPassword: string; confirmPassword: string }) {
  await postAuth<void>("reset-password", request);
}
