export const storefrontTags = ["Games", "Categories", "Platforms", "Features", "Offers", "Promotions", "Homepage", "News"] as const;

export const storefrontChanges = typeof BroadcastChannel === "function" ? new BroadcastChannel("epic-storefront-changed") : null;
