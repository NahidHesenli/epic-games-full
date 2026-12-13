export function getApiError(error: unknown, fallback: string): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null && "data" in error) {
    const data = (error as { data?: unknown }).data;
    if (typeof data === "object" && data !== null) {
      const value = data as { message?: string; detail?: string; errors?: string[] };
      if (Array.isArray(value.errors)) return value.errors.join(" ");
      return value.message ?? value.detail ?? fallback;
    }
  }
  return fallback;
}
