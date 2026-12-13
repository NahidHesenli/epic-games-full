import MediaImage from "../MediaImage/MediaImage";
import { useState, useEffect, useRef } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { Link } from "react-router-dom";
import AccountMenu from "../AccountMenu/AccountMenu";
import LanguageMenu from "../LanguageMenu/LanguageMenu";
import epicLogo from "../../assets/images/epic-logo.svg";
import { useAppSelector } from "../../app/hooks";
import { useLanguage } from "../../i18n/language";

function Header() {
  const { t } = useLanguage();
  const isAdmin = useAppSelector(({ auth }) => auth.isAuthenticated && auth.user?.roles?.includes("Admin"));
  const [epicOpen, setEpicOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) {
        setEpicOpen(false);
        setMobileOpen(false);
      }
    };

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setEpicOpen(false);
        setMobileOpen(false);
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
    <header ref={headerRef} className="relative z-50 w-full bg-[#18181c]">
      <div className="flex h-[72px] items-center justify-between px-5 lg:px-6">
        <div className="flex items-center gap-5">
          <div className="relative">
            <button type="button" aria-label={t("Epic Games menu")} aria-expanded={epicOpen} onClick={() => setEpicOpen((current) => !current)} className="group flex items-center gap-2">
              <MediaImage src={epicLogo} alt="Epic Games" className="h-9 w-8 object-contain" />
              <ChevronDown size={15} className={`text-gray-400 transition-transform duration-200 ${epicOpen ? "rotate-180" : ""}`} />
            </button>
            {epicOpen && (
              <div className="absolute left-0 top-full mt-5 w-[300px] rounded-2xl border border-white/10 bg-[#202024] p-5 shadow-2xl animate-menu-in">
                <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-gray-400">{t("Play")}</p>
                <div className="flex flex-col gap-1">
                  {["Fortnite", "Rocket League", "Fall Guys"].map((game) => (
                    <a key={game} href={`https://www.epicgames.com/site/en-US/home`} className="rounded-lg px-3 py-3 text-sm transition-colors hover:bg-white/10">
                      {game}
                    </a>
                  ))}
                </div>
                <div className="my-4 h-px bg-white/10" />
                <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-gray-400">{t("Create")}</p>
                <a href="https://www.unrealengine.com/" className="block rounded-lg px-3 py-3 text-sm hover:bg-white/10">
                  Unreal Engine
                </a>
                <a href="https://www.fab.com/" className="block rounded-lg px-3 py-3 text-sm hover:bg-white/10">
                  Fab
                </a>
              </div>
            )}
          </div>
          <div className="h-8 w-px bg-white/15" />
          <Link to="/" className="text-[25px] font-black tracking-[-1.5px] transition-opacity hover:opacity-80">
            {t("STORE")}
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            <Link to="/support" className="rounded-lg px-3 py-2 text-[14px] font-medium text-[#bcbcc0] transition-colors duration-200 hover:bg-white/10 hover:text-white">
              {t("Support")}
            </Link>
            <Link to="/distribute" className="rounded-lg px-3 py-2 text-[14px] font-medium text-[#bcbcc0] transition-colors duration-200 hover:bg-white/10 hover:text-white">
              {t("Distribute")}
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-1 md:gap-3">
          <LanguageMenu />
          <div className="hidden items-center gap-3 md:flex">
            <AccountMenu />
            {isAdmin && <Link to="/admin" className="rounded-lg border border-epic-blue/40 px-4 py-2.5 text-sm font-semibold text-epic-blue hover:bg-epic-blue/10">{t("Admin")}</Link>}
            <a href="https://launcher-public-service-prod06.ol.epicgames.com/launcher/api/installer/download/EpicGamesLauncherSetup-x86_64.exe?trackingId=2ac4ee3486b54c418eb032c50815f059" className="rounded-lg bg-[#26bbff] px-4 py-2.5 text-sm font-semibold text-black transition-colors duration-200 hover:bg-[#72d4ff]">
              {t("Download")}
            </a>
          </div>
          <button type="button" aria-label={t("Toggle navigation")} aria-expanded={mobileOpen} onClick={() => setMobileOpen(!mobileOpen)} className="rounded-lg p-2 transition-colors hover:bg-white/10 md:hidden">
            {mobileOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {mobileOpen && (
        <nav className="absolute left-0 top-full flex w-full flex-col gap-3 border-t border-white/10 bg-[#18181c] p-5 shadow-xl animate-menu-in md:hidden">
          <Link to="/support" onClick={() => setMobileOpen(false)} className="rounded-lg p-3 hover:bg-white/10">
            {t("Support")}
          </Link>
          <Link to="/distribute" onClick={() => setMobileOpen(false)} className="rounded-lg p-3 hover:bg-white/10">
            {t("Distribute")}
          </Link>
          {isAdmin && <Link to="/admin" className="rounded-lg p-3 font-semibold text-epic-blue hover:bg-white/10">{t("Admin")}</Link>}
          <Link to="/login" onClick={() => setMobileOpen(false)} className="rounded-lg bg-[#303034] p-3 text-center">
            {t("Sign in")}
          </Link>
          <a href="https://launcher-public-service-prod06.ol.epicgames.com/launcher/api/installer/download/EpicGamesLauncherSetup-x86_64.exe?trackingId=2ac4ee3486b54c418eb032c50815f059" className="rounded-lg bg-[#26bbff] p-3 text-center font-semibold text-black">
            {t("Download")}
          </a>
        </nav>
      )}
    </header>
  );
}

export default Header;
