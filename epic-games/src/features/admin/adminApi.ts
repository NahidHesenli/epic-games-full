import { backendApi } from "../../services/backendApi";
import { getApiError } from "../../utils/apiError";
import { storefrontChanges, storefrontTags } from "../../services/storefrontChanges";

export type Row = Record<string, unknown>;
export type RecordRow = Row & { id: number | string };
export type Listing = RecordRow[] | { items: RecordRow[]; totalCount: number; totalPages: number };
export const rowLabel = (row: Row) => String(row.title ?? row.name ?? row.orderNumber ?? row.id);
const uploadPaths = ["images/upload", "videos/upload"];

export const adminApi = backendApi.injectEndpoints({
  endpoints: (builder) => ({
    adminAccess: builder.query<unknown, void>({ query: () => "auth/admin-check", keepUnusedDataFor: 0 }),
    adminRead: builder.query<unknown, { path: string; params?: Record<string, string | number> }>({
      query: ({ path, params }) => ({ url: `admin/${path}`, params, cache: "no-store" }),
      providesTags: ["Admin"]
    }),
    adminWrite: builder.mutation<unknown, { path: string; method: "POST" | "PUT" | "PATCH" | "DELETE"; body?: Row | FormData }>({
      query: ({ path, method, body }) => ({ url: `admin/${path}`, method, body, timeout: path === "videos/upload" ? 120_000 : undefined }),
      invalidatesTags: (_result, error, { path }) => (error || uploadPaths.includes(path) ? [] : ["Admin", ...storefrontTags]),
      async onQueryStarted({ path }, { queryFulfilled }) {
        if (uploadPaths.includes(path)) return;
        const saved = await queryFulfilled.then(
          () => true,
          () => false
        );
        if (saved) storefrontChanges?.postMessage("updated");
      }
    })
  })
});

export const { useAdminAccessQuery, useAdminReadQuery, useAdminWriteMutation } = adminApi;

export function errorMessage(error: unknown) {
  const status = (error as { status?: number | string } | undefined)?.status;
  if (status === 401) return "Your session expired. Sign in again.";
  if (status === 403) return "Your account does not have permission for this action.";
  if (status === "FETCH_ERROR" || status === "TIMEOUT_ERROR") return "Could not reach the backend. Check the API connection and retry.";
  const data = (error as { data?: { errors?: Record<string, string[]> } } | undefined)?.data;
  if (data?.errors && typeof data.errors === "object") return Object.values(data.errors).flat().join(" ");
  return getApiError(error, typeof status === "number" ? `The backend returned HTTP ${status}.` : "The request failed. Please try again.");
}
