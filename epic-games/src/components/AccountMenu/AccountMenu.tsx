import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserRound, ChevronDown, LibraryBig, Receipt, Heart, Gift, LogOut, Shield, Trophy } from "lucide-react";
import { useAppSelector, useAppDispatch } from "../../app/hooks";
import { endBackendSession } from "../../app/store";
import { useLanguage } from "../../i18n/language";

const menuItems = [
  {
    label: "Account",
    path: "/account",
    icon: UserRound
  },
  {
    label: "My Library",
    path: "/library",
    icon: LibraryBig
  },
  {
    label: "My Achievements",
    path: "/achievements",
    icon: Trophy
  },
  {
    label: "Transactions",
    path: "/orders",
    icon: Receipt
  },
  {
    label: "Wishlist",
    path: "/wishlist",
    icon: Heart
  },
  {
    label: "Gifts",
    path: "/gifts",
    icon: Gift
  }
];

function AccountMenu({ compact = false, onSelect }: { compact?: boolean; onSelect?: () => void }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const containerRef = useRef<HTMLDivElement>(null);

  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const user = useAppSelector((state) => state.auth.user);

  useEffect(() => {
    if (!open) return;

    const handleClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClick);

    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("mousedown", handleClick);

      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const closeMenu = () => {
    setOpen(false);
    onSelect?.();
  };

  if (!user) {
    return (
      <Link
        to="/login"
        onClick={closeMenu}
        className="rounded-lg bg-white/10 px-4 py-2.5 text-sm text-white hover:bg-white/20">
        {t(compact ? "Sign in" : "Sign In")}
      </Link>
    );
  }

  return (
    <div ref={containerRef} className="relative text-white">
      {compact ? (
        <button type="button" aria-label={t("Account")} aria-expanded={open} onClick={() => setOpen((previous) => !previous)} className="grid size-11 place-items-center rounded-full bg-[#303034] text-sm font-semibold hover:bg-white/20">
          {user.displayName.slice(0, 1).toUpperCase()}
        </button>
      ) : (
        <button type="button" aria-expanded={open} onClick={() => setOpen((previous) => !previous)} className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-white/10">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#45454b] text-xs font-bold">{user.displayName.slice(0, 2).toUpperCase()}</div>
          <span className="hidden max-w-[140px] truncate text-sm lg:block">{user.displayName}</span>
          <ChevronDown size={15} className={`transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      )}
      {open && (
        <div className="absolute right-0 top-full z-[100] mt-3 max-h-[calc(100dvh-10rem)] w-[260px] max-w-[calc(100vw-2.5rem)] overflow-y-auto rounded-xl border border-white/10 bg-[#252529] p-2 shadow-2xl animate-menu-in">
          <div className="border-b border-white/10 px-4 py-4">
            <p className="truncate text-sm font-semibold">{user.displayName}</p>
            <p className="mt-1 truncate text-xs text-white/50">{user.email}</p>
          </div>
          <div className="py-2">
            {(user.roles?.includes("Admin") ? [...menuItems, { label: "Admin Panel", path: "/admin", icon: Shield }] : menuItems).map((item) => {
              const Icon = item.icon;

              return (
                <Link key={item.path} to={item.path} onClick={closeMenu} className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm text-white/70 hover:bg-white/10 hover:text-white">
                  <Icon size={18} />
                  {t(item.label)}
                </Link>
              );
            })}
          </div>
          <div className="border-t border-white/10 pt-2">
            <button
              type="button"
              disabled={signingOut}
              onClick={async () => {
                setSigningOut(true);
                setLogoutError("");
                try {
                  await dispatch(endBackendSession());
                  closeMenu();
                  navigate("/", { replace: true });
                } catch {
                  setLogoutError("Could not sign out. Please try again.");
                } finally {
                  setSigningOut(false);
                }
              }}
              className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm text-white/70 hover:bg-white/10 hover:text-white">
              <LogOut size={18} />
              {signingOut ? t("Signing out…") : t("Sign Out")}
            </button>
            {logoutError && <p role="alert" className="px-4 pb-2 text-sm text-red-400">{logoutError}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

export default AccountMenu;
