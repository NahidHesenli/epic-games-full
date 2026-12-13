const apiUrl = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");
const apiOrigin = /^https?:\/\//i.test(apiUrl) ? new URL(apiUrl).origin : window.location.origin;

export function backendMediaUrl(value?: string | null): string {
  if (!value) return "";
  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  const path = value.startsWith("/") ? value : `/${value}`;
  if (path.startsWith("//")) return "";
  return path.startsWith("/uploads/") ? new URL(path, apiOrigin).toString() : path;
}
