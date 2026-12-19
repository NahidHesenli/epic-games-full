export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface BackendGame {
  id: number;
  title: string;
  slug: string;
  description: string;
  price: number;
  cover: string | null;
  banner: string | null;
  releaseStatus: string;
  categories: string[];
  platforms: string[];
  features: string[];
  originalPrice: number | null;
  discountPercent: number;
  discountEndsAt: string | null;
  isFreePromotion: boolean;
}

export interface BackendGameMedia {
  id: number;
  type: string;
  src: string;
  thumbnail: string | null;
  displayOrder: number;
}

export interface BackendRequirement {
  type: string;
  os: string;
  processor: string;
  memory: string;
  graphics: string;
  storage: string;
  directX: string | null;
  additionalNotes: string | null;
}

export interface BackendGameDetails {
  game: BackendGame;
  about: string;
  developer: string;
  publisher: string;
  releaseDate: string | null;
  ageRating: string | null;
  logo: string | null;
  media: BackendGameMedia[];
  requirements: BackendRequirement[];
  officialPageUrl?: string | null;
}

export interface GameOffer {
  id: number;
  gameId: number;
  title: string;
  slug: string;
  description: string;
  type: "edition" | "dlc";
  price: number;
  imageUrl: string | null;
  includesBaseGame: boolean;
  requiresBaseGame: boolean;
  isPublished: boolean;
  displayOrder: number;
  includedDlcIds: number[];
}

export interface HomepageGame {
  id: number;
  slug: string;
  title: string;
  description: string;
  releaseStatus: string;
  releaseDate: string | null;
  coverImage: string | null;
  bannerImage: string | null;
  price: number;
  originalPrice: number | null;
  discountPercent: number;
  promotionStartsAt: string | null;
  promotionEndsAt: string | null;
  paidSalesCount: number;
  isPermanentlyFree: boolean;
  upcomingFreeStartsAt: string | null;
  upcomingFreeEndsAt: string | null;
}

export interface HeroSlide {
  id: number;
  title: string;
  description: string;
  imageUrl: string;
  buttonText: string;
  displayOrder: number;
  isPublished: boolean;
  visibleFrom: string | null;
  visibleUntil: string | null;
  game: HomepageGame | null;
}

export interface HomepageSection {
  id: number;
  title: string;
  slug: string;
  sectionType: number;
  source: number;
  displayOrder: number;
  maxItems: number;
  isPublished: boolean;
  visibleFrom: string | null;
  visibleUntil: string | null;
  games: HomepageGame[];
}

export interface Homepage {
  generatedAt: string;
  heroSlides: HeroSlide[];
  sections: HomepageSection[];
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  image: string | null;
  gameCount: number;
}
export interface CatalogFacet {
  id: number;
  name: string;
  slug: string;
}

export interface CartItem {
  id: number;
  type: string;
  gameId: number;
  offerId: number | null;
  title: string;
  slug: string;
  image: string | null;
  quantity: number;
  originalPrice: number;
  price: number;
  discountAmount: number;
  discountPercent: number;
  discountEndsAt: string | null;
  isFreePromotion: boolean;
  isAvailable: boolean;
  unavailableReason: string | null;
  addedAt: string;
}
export interface Cart {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  discountAmount: number;
  total: number;
  hasUnavailableItems: boolean;
  canCheckout: boolean;
}

export interface WishlistItem {
  gameId: number;
  title: string;
  slug: string;
  description: string;
  price: number;
  originalPrice: number | null;
  discountPercent: number;
  discountEndsAt: string | null;
  isFreePromotion: boolean;
  cover: string | null;
  banner: string | null;
  releaseStatus: string;
  addedAt: string;
}

export interface OrderItem {
  id: number;
  productType: string;
  gameId: number;
  offerId: number | null;
  productName: string;
  productSlug: string;
  basePrice: number;
  discountPercent: number;
  discountAmount: number;
  finalPrice: number;
  currency: string;
}
export interface BackendOrder {
  id: string;
  orderNumber: string;
  status: string;
  currency: string;
  subtotal: number;
  discountAmount: number;
  total: number;
  createdAt: string;
  completedAt: string | null;
  items: OrderItem[];
  isGift: boolean;
}
export interface OrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  currency: string;
  total: number;
  itemCount: number;
  createdAt: string;
  completedAt: string | null;
  isGift: boolean;
}
export interface GiftProduct {
  gameId: number;
  offerId?: number;
}
export interface GiftQuote {
  gameId: number;
  offerId: number | null;
  title: string;
  gameSlug: string;
  image: string | null;
  price: number;
  artwork: string | null;
  ageRating: string | null;
  originalPrice: number;
  discountPercent: number;
  discountEndsAt: string | null;
}
export interface GiftRecipient {
  id: string;
  displayName: string;
}
export type GiftStatus = "pending" | "scheduled" | "accepted" | "declined" | "expired" | "already-owned" | "unavailable";
export type GiftView = "all" | "unopened" | "received" | "sent";
export interface StoreGift {
  id: string;
  orderNumber: string;
  productName: string;
  gameSlug: string;
  image: string | null;
  senderName: string;
  recipientName: string;
  message: string;
  price: number;
  sentAt: string;
  deliverAt: string;
  expiresAt: string;
  resolvedAt: string | null;
  status: GiftStatus;
  isSent: boolean;
}
export interface GiftResult {
  message: string;
  gift: StoreGift | null;
}
export interface SendGiftRequest extends GiftProduct {
  requestId: string;
  recipientId: string;
  message?: string;
  deliverAt?: string;
  expectedPrice: number;
  acceptedTerms: boolean;
}
export interface CheckoutResult {
  succeeded: boolean;
  statusCode: number;
  message: string;
  order: BackendOrder | null;
  currentCart: Cart | null;
}

export interface LibraryOffer {
  offerId: number;
  title: string;
  slug: string;
  acquiredAt: string;
  orderId: string | null;
  acquisitionSource: string;
}
export interface LibraryGame {
  gameId: number;
  title: string;
  slug: string;
  cover: string | null;
  developer: string;
  publisher: string;
  isPublished: boolean;
  isArchived: boolean;
  acquiredAt: string;
  orderId: string | null;
  acquisitionSource: string;
  editions: LibraryOffer[];
  dlcs: LibraryOffer[];
}

export interface NewsListItem {
  id: number;
  title: string;
  slug: string;
  summary: string;
  coverImage: string | null;
  author: string;
  isPublished: boolean;
  publishedAt: string | null;
}
export interface NewsDetails extends NewsListItem {
  content: string;
  createdAt: string;
  updatedAt: string | null;
}
export type NewsPage = PagedResult<NewsListItem>;
