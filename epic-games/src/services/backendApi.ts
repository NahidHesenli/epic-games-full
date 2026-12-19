import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { getAccessToken, getSessionVersion, refreshBackendSession } from "./backendSession";
import type { ActiveSession, User } from "../types/auth";
import type { BackendOrder, Cart, CheckoutResult, GiftProduct, GiftQuote, GiftRecipient, GiftResult, GiftView, LibraryGame, OrderSummary, PagedResult, SendGiftRequest, StoreGift, WishlistItem } from "../types/backend";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_URL || "/api",

  timeout: 15000,

  credentials: "include",

  prepareHeaders: (headers) => {
    const token = getAccessToken();

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    return headers;
  }
});

const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extraOptions) => {
  const token = getAccessToken();

  const version = getSessionVersion();

  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error?.status === 401 && token && version === getSessionVersion()) {
    const refreshed = await refreshBackendSession(token, version);

    if (refreshed && version === getSessionVersion() && !api.signal.aborted) {
      result = await rawBaseQuery(args, api, extraOptions);
    }
  }

  if (version !== getSessionVersion()) {
    return {
      error: {
        status: "CUSTOM_ERROR",
        error: "Session changed."
      }
    };
  }

  return result;
};

export const backendApi = createApi({
  reducerPath: "backendApi",

  baseQuery: baseQueryWithReauth,

  tagTypes: ["Games", "Categories", "Platforms", "Features", "Offers", "Promotions", "Homepage", "Cart", "Wishlist", "User", "Sessions", "Orders", "Library", "News", "Admin", "Gifts", "Achievements", "GameReviews"],

  endpoints: (builder) => ({
    getConnectionTest: builder.query<unknown, void>({
      query: () => ({
        url: "games",

        params: {
          page: 1,
          pageSize: 2
        }
      })
    }),

    getMe: builder.query<User, void>({
      query: () => "auth/me",

      providesTags: ["User"]
    }),

    updateProfile: builder.mutation<void, { displayName: string }>({
      query: (body) => ({ url: "auth/profile", method: "PUT", body }),
      invalidatesTags: ["User"]
    }),

    changePassword: builder.mutation<
      void,
      {
        currentPassword: string;
        newPassword: string;
        confirmPassword: string;
      }
    >({
      query: (body) => ({ url: "auth/change-password", method: "POST", body })
    }),

    getSessions: builder.query<ActiveSession[], void>({
      query: () => "auth/sessions",
      providesTags: ["Sessions"]
    }),

    revokeSession: builder.mutation<void, string>({
      query: (id) => ({ url: `auth/sessions/${id}`, method: "DELETE" }),
      invalidatesTags: ["Sessions"]
    }),

    logoutAll: builder.mutation<void, void>({
      query: () => ({ url: "auth/logout-all", method: "POST" }),
      invalidatesTags: ["Sessions"]
    }),

    getWishlist: builder.query<PagedResult<WishlistItem>, { page?: number; pageSize?: number }>({
      query: (params) => ({ url: "wishlist", params }),
      providesTags: (result) => (result ? [...result.items.map((item) => ({ type: "Wishlist" as const, id: item.gameId })), { type: "Wishlist", id: "LIST" }] : [{ type: "Wishlist", id: "LIST" }])
    }),
    wishlistExists: builder.query<{ exists: boolean }, number>({
      query: (gameId) => `wishlist/${gameId}/exists`,
      providesTags: (_result, _error, gameId) => [{ type: "Wishlist", id: gameId }]
    }),
    wishlistCount: builder.query<{ count: number }, void>({
      query: () => "wishlist/count",
      providesTags: [{ type: "Wishlist", id: "LIST" }]
    }),
    addWishlist: builder.mutation<void, number>({
      query: (gameId) => ({ url: `wishlist/${gameId}`, method: "POST" }),
      invalidatesTags: (_result, _error, gameId) => [
        { type: "Wishlist", id: gameId },
        { type: "Wishlist", id: "LIST" }
      ]
    }),
    removeWishlist: builder.mutation<void, number>({
      query: (gameId) => ({ url: `wishlist/${gameId}`, method: "DELETE" }),
      invalidatesTags: (_result, _error, gameId) => [
        { type: "Wishlist", id: gameId },
        { type: "Wishlist", id: "LIST" }
      ]
    }),
    getCart: builder.query<Cart, void>({ query: () => "cart", providesTags: [{ type: "Cart", id: "CURRENT" }] }),
    addBaseGameToCart: builder.mutation<void, number>({
      query: (gameId) => ({ url: `cart/base-games/${gameId}`, method: "POST" }),
      invalidatesTags: [{ type: "Cart", id: "CURRENT" }]
    }),
    addOfferToCart: builder.mutation<void, number>({
      query: (offerId) => ({ url: `cart/offers/${offerId}`, method: "POST" }),
      invalidatesTags: [{ type: "Cart", id: "CURRENT" }]
    }),
    removeCartItem: builder.mutation<void, number>({
      query: (itemId) => ({ url: `cart/items/${itemId}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Cart", id: "CURRENT" }]
    }),
    clearCart: builder.mutation<void, void>({
      query: () => ({ url: "cart", method: "DELETE" }),
      invalidatesTags: [{ type: "Cart", id: "CURRENT" }]
    }),
    checkout: builder.mutation<CheckoutResult, { cartItemIds: number[]; expectedTotal: number; idempotencyKey: string; simulatePayment: boolean; acceptedTerms: boolean }>({
      query: ({ idempotencyKey, ...body }) => ({
        url: "checkout",
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
        body: { ...body, currency: "USD" }
      }),
      invalidatesTags: (result) =>
        result?.succeeded ? [{ type: "Cart", id: "CURRENT" }, "Orders", "Library", "Wishlist", "Achievements", "GameReviews"] : [{ type: "Cart", id: "CURRENT" }, "Orders", "Library"]
    }),
    getGifts: builder.query<PagedResult<StoreGift>, { view: GiftView; page: number; pageSize: number }>({
      query: (params) => ({ url: "gifts", params }),
      providesTags: ["Gifts"]
    }),
    getGiftCount: builder.query<{ count: number }, void>({
      query: () => "gifts/pending-count",
      providesTags: ["Gifts"]
    }),
    getGiftQuote: builder.query<GiftQuote, GiftProduct>({
      query: (params) => ({ url: "gifts/quote", params }),
      providesTags: ["Games", "Offers", "Promotions"]
    }),
    findGiftRecipient: builder.mutation<GiftRecipient, string>({
      query: (recipient) => ({ url: "gifts/recipient", method: "POST", body: { recipient } })
    }),
    sendGift: builder.mutation<GiftResult, SendGiftRequest>({
      query: ({ requestId, ...body }) => ({ url: "gifts", method: "POST", body, headers: { "Idempotency-Key": requestId } }),
      invalidatesTags: (result) => result ? ["Gifts", "Orders"] : []
    }),
    respondToGift: builder.mutation<GiftResult, { id: string; accept: boolean }>({
      query: ({ id, accept }) => ({ url: `gifts/${id}/${accept ? "accept" : "decline"}`, method: "POST" }),
      invalidatesTags: (result) => result?.gift?.status === "accepted" ? ["Gifts", "Library", "Wishlist", "Cart", "Achievements", "GameReviews"] : ["Gifts"]
    }),
    getOrders: builder.query<PagedResult<OrderSummary>, { page?: number; pageSize?: number }>({
      query: (params) => ({ url: "orders", params }),
      providesTags: ["Orders"]
    }),
    getOrder: builder.query<BackendOrder, string>({
      query: (id) => `orders/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Orders", id }]
    }),
    getLibrary: builder.query<PagedResult<LibraryGame>, { search?: string; sort?: string; page?: number; pageSize?: number }>({
      query: (params) => ({ url: "library", params }),
      providesTags: ["Library"]
    }),
    ownsGame: builder.query<{ owned: boolean; acquiredAt: string | null; orderId: string | null; acquisitionSource: string | null }, number>({
      query: (gameId) => `library/games/${gameId}/owned`,
      providesTags: (_result, _error, gameId) => [{ type: "Library", id: gameId }]
    }),
    ownsOffer: builder.query<{ owned: boolean }, number>({
      query: (offerId) => `library/offers/${offerId}/owned`,
      providesTags: (_result, _error, offerId) => [{ type: "Library", id: `offer-${offerId}` }]
    })
  })
});

export const {
  useGetConnectionTestQuery,

  useGetMeQuery,
  useUpdateProfileMutation,
  useChangePasswordMutation,
  useGetSessionsQuery,
  useRevokeSessionMutation,
  useLogoutAllMutation,
  useGetWishlistQuery,
  useWishlistExistsQuery,
  useWishlistCountQuery,
  useAddWishlistMutation,
  useRemoveWishlistMutation,
  useGetCartQuery,
  useAddBaseGameToCartMutation,
  useAddOfferToCartMutation,
  useRemoveCartItemMutation,
  useClearCartMutation,
  useCheckoutMutation,
  useGetGiftsQuery,
  useGetGiftCountQuery,
  useGetGiftQuoteQuery,
  useFindGiftRecipientMutation,
  useSendGiftMutation,
  useRespondToGiftMutation,
  useGetOrdersQuery,
  useGetOrderQuery,
  useGetLibraryQuery,
  useOwnsGameQuery,
  useOwnsOfferQuery
} = backendApi;
