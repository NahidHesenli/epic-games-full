export interface Field {
  key: string;
  label: string;
  kind?: "text" | "textarea" | "number" | "date" | "datetime" | "boolean" | "select" | "lookup" | "multi" | "image" | "media" | "rows";
  required?: boolean;
  max?: number;
  min?: number;
  step?: number;
  initial?: string | number | boolean;
  options?: [string | number, string][];
  lookup?: string;
  fields?: Field[];
}

export interface Resource {
  path: string;
  title: string;
  singular: string;
  description?: string;
  fields?: Field[];
  paged?: boolean;
  search?: boolean;
  detail?: boolean;
  publish?: boolean;
  remove?: "delete" | "archive";
  reorder?: boolean;
  disable?: boolean;
}

const text = (key: string, label: string, max: number, required = true): Field => ({ key, label, max, required });
const long = (key: string, label: string, max: number, required = true): Field => ({ ...text(key, label, max, required), kind: "textarea" });
const image = (key: string, label: string, required = false): Field => ({ ...text(key, label, 1000, required), kind: "image" });
const number = (key: string, label: string, min = 0, max = 2147483647, initial = min, step = 1): Field => ({
  key,
  label,
  kind: "number",
  required: true,
  min,
  max,
  initial,
  step
});
const select = (key: string, label: string, options: Field["options"]): Field => ({
  key,
  label,
  kind: "select",
  options,
  initial: options?.[0]?.[0]
});
const flag = (key: string, label: string, initial = false): Field => ({ key, label, kind: "boolean", initial });
const dateTime = (key: string, label: string, required = false): Field => ({ key, label, kind: "datetime", required });
const order = number("displayOrder", "Display order");
const position = number("displayOrder", "Display order", 0, 1000);
const visibility = [flag("isPublished", "Published"), dateTime("visibleFrom", "Visible from"), dateTime("visibleUntil", "Visible until")];
const nameSlug = [text("name", "Name", 100), text("slug", "Slug", 100)];
export const lookup = (key: string, label: string, path: string, multiple = false, required = false): Field => ({
  key,
  label,
  kind: multiple ? "multi" : "lookup",
  lookup: path,
  required
});
export const resources: Record<string, Resource> = {
  games: {
    path: "games",
    title: "Games",
    singular: "game",
    description: "Manage game listings, media, editions, DLC and promotions.",
    paged: true,
    search: true,
    detail: true,
    publish: true,
    remove: "archive",
    fields: [
      text("title", "Title", 200),
      text("slug", "Slug", 200),
      long("description", "Short description", 2000),
      long("about", "About the game", 30000),
      number("basePrice", "Base price (USD)", 0, 999999.99, 0, 0.01),
      select("releaseStatus", "Release status", [
        ["released", "Released"],
        ["upcoming", "Upcoming"],
        ["pre-purchase", "Pre-purchase"]
      ]),
      text("developer", "Developer", 200),
      text("publisher", "Publisher", 200),
      { key: "releaseDate", label: "Release date", kind: "date" },
      text("ageRating", "Age rating", 30, false),
      image("coverImage", "Cover image"),
      image("bannerImage", "Banner image"),
      image("logoImage", "Logo image"),
      lookup("categoryIds", "Categories", "categories", true),
      {
        key: "media",
        label: "Gallery media",
        kind: "rows",
        max: 30,
        fields: [
          select("type", "Type", [
            ["image", "Image"],
            ["video", "Video"]
          ]),
          position,
          { ...text("url", "Media URL", 2000), kind: "media" },
          { ...image("thumbnailUrl", "Thumbnail URL (optional)"), max: 2000 }
        ]
      },
      {
        key: "requirements",
        label: "System requirements",
        kind: "rows",
        max: 2,
        fields: [
          select("type", "Profile", [
            ["minimum", "Minimum"],
            ["recommended", "Recommended"]
          ]),
          text("os", "Operating system", 200),
          text("processor", "Processor", 300),
          text("memory", "Memory", 100),
          text("graphics", "Graphics", 300),
          text("storage", "Storage", 100),
          text("directX", "DirectX", 50, false),
          long("additionalNotes", "Additional notes", 2000, false)
        ]
      }
    ]
  },
  categories: {
    path: "categories",
    title: "Categories",
    singular: "category",
    fields: [...nameSlug, image("imageUrl", "Category image")],
    remove: "delete"
  },
  platforms: { path: "platforms", title: "Platforms", singular: "platform", fields: nameSlug, remove: "delete" },
  features: { path: "features", title: "Features", singular: "feature", fields: nameSlug, remove: "delete" },
  sections: {
    path: "homepage/sections",
    title: "Homepage sections",
    singular: "section",
    publish: true,
    remove: "delete",
    reorder: true,
    fields: [
      text("title", "Title", 160),
      text("slug", "Slug", 160),
      select("sectionType", "Section type", [
        [1, "Featured games"],
        [2, "Top sellers"],
        [3, "New releases"],
        [4, "Coming soon"],
        [5, "Free games"],
        [6, "Upcoming free games"],
        [7, "Discounted games"]
      ]),
      select("source", "Game selection", [
        [1, "Manual"],
        [2, "Automatic"]
      ]),
      order,
      number("maxItems", "Maximum games", 1, 50, 12),
      ...visibility
    ]
  },
  hero: {
    path: "homepage/hero-slides",
    title: "Hero slides",
    singular: "slide",
    publish: true,
    remove: "delete",
    reorder: true,
    fields: [
      text("title", "Title", 200),
      long("description", "Description", 1000),
      image("imageUrl", "Slide image", true),
      text("buttonText", "Button text", 80),
      lookup("gameId", "Linked game", "games"),
      order,
      ...visibility
    ]
  },
  news: {
    path: "news",
    title: "News",
    singular: "article",
    description: "New articles are saved as drafts. Select Publish to show an article on the News page.",
    paged: true,
    search: true,
    detail: true,
    publish: true,
    remove: "delete",
    fields: [
      text("title", "Title", 250),
      text("slug", "Slug", 250),
      text("author", "Author", 150),
      image("coverImage", "Cover image"),
      long("summary", "Summary", 1000),
      long("content", "Article content", 50000)
    ]
  },
  orders: { path: "orders", title: "Orders", singular: "order", paged: true, detail: true, description: "Review orders, totals and purchased items." }
};

export const offers: Field[] = [
  text("title", "Title", 200),
  text("slug", "Slug", 200),
  long("description", "Description", 5000),
  select("type", "Offer type", [
    ["edition", "Edition"],
    ["dlc", "DLC"]
  ]),
  number("price", "Price (USD)", 0, 999999.99, 0, 0.01),
  image("imageUrl", "Offer image"),
  position
];
export const promotions: Field[] = [
  text("name", "Promotion name", 200),
  number("discountPercent", "Discount (%)", 1, 100, 10),
  dateTime("startsAt", "Starts at", true),
  dateTime("endsAt", "Ends at", true),
  flag("isEnabled", "Enabled", true)
];
export const achievements: Field[] = [
  text("title", "Title", 100),
  long("description", "Description", 500),
  select("metric", "Progress metric", [["sessions", "Sessions started"], ["play-seconds", "Play time (seconds)"]]),
  number("target", "Required sessions or seconds", 1, 3600000, 1),
  number("xp", "XP", 5, 200, 25, 5),
  flag("hidden", "Hide details until unlocked"),
  flag("isArchived", "Archived")
];
export const sectionItems = [lookup("gameId", "Game", "games", false, true), order];
