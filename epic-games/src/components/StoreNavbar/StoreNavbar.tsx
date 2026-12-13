import { useState, useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import { ChevronDown, Heart, ShoppingCart } from "lucide-react";
import StoreSearch from "../StoreSearch/StoreSearch";
import { useAppSelector } from "../../app/hooks";
import { useGetCartQuery, useWishlistCountQuery } from "../../services/backendApi";
import { useLanguage } from "../../i18n/language";

const navigation = [
  { label: "Discover", path: "/" },
  { label: "Browse", path: "/browse" },
  { label: "News", path: "/news" }
];

function StoreNavbar() {
  const { t } = useLanguage();
  const [mobileMenu, setMobileMenu] = useState(false);

  const mobileMenuRef = useRef<HTMLDivElement>(null);

  const authenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const { data: wishlist } = useWishlistCountQuery(undefined, { skip: !authenticated });
  const { data: cart } = useGetCartQuery(undefined, { skip: !authenticated });
  const wishlistCount = wishlist?.count ?? 0;
  const cartCount = cart?.itemCount ?? 0;

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (!mobileMenuRef.current?.contains(event.target as Node)) {
        setMobileMenu(false);
      }
    };

    const handleKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenu(false);
      }
    };

    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("mousedown", handleClick);

      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  return (
    <nav className="sticky top-0 z-40 w-full bg-epic-bg">
      <div className="mx-auto flex h-[76px] sm:h-[100px] w-[90%] max-w-[1600px] items-center gap-3 sm:gap-8 xl:w-[75%]">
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
              }>
              {t(item.label)}
            </NavLink>
          ))}
        </div>
        <div ref={mobileMenuRef} className="relative md:hidden">
          <button type="button" aria-expanded={mobileMenu} onClick={() => setMobileMenu((previous) => !previous)} className="flex items-center gap-1 text-sm">
            {t("Menu")}
            <ChevronDown size={16} className={`transition-transform ${mobileMenu ? "rotate-180" : ""}`} />
          </button>
          {mobileMenu && (
            <div className="absolute right-0 top-full mt-4 w-40 rounded-xl animate-menu-in">
              {navigation.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/"}
                  onClick={() => setMobileMenu(false)}
                  className={({ isActive }) =>
                    `block rounded-lg
                                        px-4 py-3 text-sm
                                        hover:bg-white/10 ${isActive ? "text-white" : "text-white/60"}`
                  }>
                  {t(item.label)}
                </NavLink>
              ))}
            </div>
          )}
        </div>
        {authenticated && (
          <div className="ml-auto flex items-center gap-3 sm:gap-5">
            <NavLink
              to="/library"
              className={({ isActive }) => `hidden text-sm transition-colors hover:text-white xl:block ${isActive ? "text-white" : "text-white/60"}`}>
              {t("Library")}
            </NavLink>
            <NavLink
              to="/wishlist"
              aria-label={t("Wishlist")}
              className={({ isActive }) => `flex items-center gap-2 text-sm transition-colors hover:text-white ${isActive ? "text-white" : "text-white/60"}`}>
              <span className="hidden lg:block">{t("Wishlist")}</span>
              <Heart size={20} className="lg:hidden" />
              {wishlistCount > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs font-semibold text-black">{wishlistCount}</span>}
            </NavLink>
            <NavLink to="/cart" aria-label={t("Cart")} className={({ isActive }) => `flex items-center gap-2 text-sm transition-colors hover:text-white ${isActive ? "text-white" : "text-white/60"}`}>
              <span className="hidden lg:block">{t("Cart")}</span>
              <ShoppingCart size={20} className="lg:hidden" />
              {cartCount > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs font-semibold text-black">{cartCount}</span>}
            </NavLink>
          </div>
        )}
      </div>
    </nav>
  );
}

export default StoreNavbar;
