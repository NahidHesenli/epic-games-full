import { useState, useEffect, useId, useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Bookmark, ChevronDown, Gift, Heart, ShoppingCart } from "lucide-react";
import StoreSearch from "../StoreSearch/StoreSearch";
import { useAppSelector } from "../../app/hooks";
import { useGetCartQuery, useGetGiftCountQuery, useWishlistCountQuery } from "../../services/backendApi";
import { useLanguage } from "../../i18n/language";

const navigation = [
  { label: "Discover", path: "/" },
  { label: "Browse", path: "/browse" },
  { label: "News", path: "/news" },
];

function StoreNavbar() {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const currentSection = navigation.find(({ path }) => path === pathname || (path !== "/" && pathname.startsWith(`${path}/`)));
  const [mobileMenu, setMobileMenu] = useState(false);

  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileMenuId = useId();

  const authenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const { data: wishlist } = useWishlistCountQuery(undefined, { skip: !authenticated });
  const { data: cart } = useGetCartQuery(undefined, { skip: !authenticated });
  const { data: gifts } = useGetGiftCountQuery(undefined, { skip: !authenticated, pollingInterval: 60000, refetchOnMountOrArgChange: true });
  const wishlistCount = wishlist?.count ?? 0;
  const cartCount = cart?.itemCount ?? 0;

  useEffect(() => {
    if (!mobileMenu) return;

    const handleClick = (event: PointerEvent) => {
      if (!mobileMenuRef.current?.contains(event.target as Node)) {
        setMobileMenu(false);
      }
    };

    const handleKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenu(false);
        if (mobileMenuRef.current?.contains(document.activeElement)) mobileMenuButtonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handleClick);
    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("pointerdown", handleClick);

      document.removeEventListener("keydown", handleKey);
    };
  }, [mobileMenu]);

  return (
    <nav className="sticky top-0 z-40 w-full bg-epic-bg">
      <div className="relative mx-auto grid h-[76px] w-[90%] max-w-[1600px] grid-cols-[1fr_auto_1fr] items-center gap-2 md:flex md:h-[100px] md:gap-8 xl:w-[75%]">
        <StoreSearch />
        <div className="hidden items-center gap-6 md:flex">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `text-sm transition-colors
                duration-200 hover:text-white ${isActive ? "text-white" : "text-white/60"}`
              }
            >
              {t(item.label)}
            </NavLink>
          ))}
        </div>
        <div ref={mobileMenuRef} className="min-w-0 justify-self-center md:hidden">
          <button
            ref={mobileMenuButtonRef}
            type="button"
            aria-expanded={mobileMenu}
            aria-controls={mobileMenu ? mobileMenuId : undefined}
            onClick={() => setMobileMenu((previous) => !previous)}
            className="flex min-h-11 max-w-full items-center gap-1 rounded-lg px-2 text-sm font-medium hover:bg-white/5"
          >
            <span className="truncate">{t(currentSection?.label ?? "Discover")}</span>
            <ChevronDown size={16} className={`shrink-0 transition-transform ${mobileMenu ? "rotate-180" : ""}`} />
          </button>
          {mobileMenu && (
            <div
              id={mobileMenuId}
              className="absolute inset-x-0 top-full z-50 max-h-[50dvh] overflow-y-auto rounded-xl border border-white/10 bg-[#202024] p-2 shadow-2xl animate-menu-in"
            >
              {navigation.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/"}
                  onClick={() => setMobileMenu(false)}
                  className={({ isActive }) => `block rounded-lg px-4 py-3 text-sm hover:bg-white/10 ${isActive ? "bg-white/5 text-white" : "text-white/70"}`}
                >
                  {t(item.label)}
                </NavLink>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center justify-self-end md:ml-auto md:gap-5">
          {authenticated && (
            <>
              <NavLink to="/library" className={({ isActive }) => `hidden text-sm transition-colors hover:text-white xl:block ${isActive ? "text-white" : "text-white/60"}`}>
                {t("Library")}
              </NavLink>
              <NavLink
                to="/wishlist"
                aria-label={t("Wishlist")}
                className={({ isActive }) =>
                  `relative flex size-10 items-center justify-center rounded-lg text-sm transition-colors hover:text-white md:size-auto md:gap-2 ${isActive ? "text-white" : "text-white/60"}`
                }
              >
                <span className="hidden lg:block">{t("Wishlist")}</span>
                <Bookmark size={22} className="md:hidden" />
                <Heart size={20} className="hidden md:block lg:hidden" />
                {wishlistCount > 0 && (
                  <span className="absolute top-0 right-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-epic-blue px-1 text-[10px] font-semibold text-black md:static md:h-5 md:min-w-5 md:bg-white md:text-xs">
                    {wishlistCount}
                  </span>
                )}
              </NavLink>
            </>
          )}
          <NavLink
            to="/gifts"
            aria-label={t("Gifts")}
            className={({ isActive }) =>
              `relative flex size-10 items-center justify-center rounded-lg text-sm hover:text-white md:size-auto md:gap-2 ${isActive ? "text-white" : "text-white/60"}`
            }
          >
            <span className="hidden lg:block">{t("Gifts")}</span>
            <Gift size={22} className="lg:hidden" />
            {!!gifts?.count && (
              <span className="absolute top-0 right-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-epic-blue px-1 text-[10px] font-semibold text-black md:static md:h-5 md:min-w-5 md:bg-white md:text-xs">
                {gifts.count > 99 ? "99+" : gifts.count}
              </span>
            )}
          </NavLink>
          {authenticated && (
            <NavLink
              to="/cart"
              aria-label={t("Cart")}
              className={({ isActive }) =>
                `relative flex size-10 items-center justify-center rounded-lg text-sm transition-colors hover:text-white md:size-auto md:gap-2 ${isActive ? "text-white" : "text-white/60"}`
              }
            >
              <span className="hidden lg:block">{t("Cart")}</span>
              <ShoppingCart size={20} className="lg:hidden" />
              {cartCount > 0 && (
                <span className="absolute top-0 right-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-epic-blue px-1 text-[10px] font-semibold text-black md:static md:h-5 md:min-w-5 md:bg-white md:text-xs">
                  {cartCount}
                </span>
              )}
            </NavLink>
          )}
        </div>
      </div>
    </nav>
  );
}

export default StoreNavbar;
