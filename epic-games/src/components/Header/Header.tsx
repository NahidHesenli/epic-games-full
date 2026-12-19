import MediaImage from "../MediaImage/MediaImage";
import { useState, useEffect, useId, useRef } from "react";
import { ChevronDown, ChevronRight, Menu, X } from "lucide-react";
import { Link } from "react-router-dom";
import AccountMenu from "../AccountMenu/AccountMenu";
import LanguageMenu from "../LanguageMenu/LanguageMenu";
import epicLogo from "../../assets/images/epic-logo.svg";
import { useAppSelector } from "../../app/hooks";
import { useLanguage } from "../../i18n/language";

const launcherUrl =
  "https://launcher-public-service-prod06.ol.epicgames.com/launcher/api/installer/download/EpicGamesLauncherSetup-x86_64.exe?trackingId=2ac4ee3486b54c418eb032c50815f059";

function Header() {
  const { t } = useLanguage();
  const isAdmin = useAppSelector(({ auth }) => auth.isAuthenticated && auth.user?.roles?.includes("Admin"));
  const [epicOpen, setEpicOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const mobileDialogRef = useRef<HTMLDialogElement>(null);
  const mobileDialogId = useId();
  const mobileDownload = (
    <a href={launcherUrl} className="rounded-lg bg-epic-blue px-3 py-2 text-sm font-semibold text-black transition-colors hover:bg-[#72d4ff]">
      {t("Download")}
    </a>
  );
  const closeMobileMenu = () => mobileDialogRef.current?.close();

  useEffect(() => {
    if (!mobileOpen) return;

    const dialog = mobileDialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    const desktop = window.matchMedia("(min-width: 48rem)");
    const handleResize = () => {
      if (desktop.matches) dialog?.close();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    desktop.addEventListener("change", handleResize);
    return () => {
      desktop.removeEventListener("change", handleResize);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) {
        setEpicOpen(false);
      }
    };

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setEpicOpen(false);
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
    <header ref={headerRef} className="relative z-50 w-full bg-epic-bg md:bg-[#18181c]">
      <div className="flex h-[72px] items-center justify-between gap-2 px-4 sm:px-5 lg:px-6">
        <div className="flex min-w-0 items-center gap-3 md:gap-5">
          <div className="relative">
            <button
              type="button"
              aria-label={t("Epic Games menu")}
              aria-expanded={epicOpen}
              onClick={() => setEpicOpen((current) => !current)}
              className="group flex items-center gap-2"
            >
              <MediaImage src={epicLogo} alt="Epic Games" className="h-9 w-8 object-contain" />
              <ChevronDown size={15} className={`text-gray-400 transition-transform duration-200 ${epicOpen ? "rotate-180" : ""}`} />
            </button>
            {epicOpen && (
              <div className="absolute left-0 top-full mt-5 w-[300px] max-w-[calc(100vw-2rem)] rounded-2xl border border-white/10 bg-[#202024] p-5 shadow-2xl animate-menu-in">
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
          <div className="hidden h-8 w-px bg-white/15 md:block" />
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
        <div className="flex shrink-0 items-center gap-2 md:gap-3">
          <div className="hidden md:block">
            <LanguageMenu />
          </div>
          <div className="hidden items-center gap-3 md:flex">
            <AccountMenu />
            {isAdmin && (
              <Link to="/admin" className="rounded-lg border border-epic-blue/40 px-4 py-2.5 text-sm font-semibold text-epic-blue hover:bg-epic-blue/10">
                {t("Admin")}
              </Link>
            )}
            <a href={launcherUrl} className="rounded-lg bg-[#26bbff] px-4 py-2.5 text-sm font-semibold text-black transition-colors duration-200 hover:bg-[#72d4ff]">
              {t("Download")}
            </a>
          </div>
          <div className="flex items-center gap-1 md:hidden">
            {mobileDownload}
            <button
              type="button"
              aria-label={t("Toggle navigation")}
              aria-expanded={mobileOpen}
              aria-controls={mobileDialogId}
              onClick={() => {
                setEpicOpen(false);
                setMobileOpen(true);
              }}
              className="grid size-11 place-items-center rounded-lg transition-colors hover:bg-white/10"
            >
              <Menu />
            </button>
          </div>
        </div>
      </div>
      <dialog
        ref={mobileDialogRef}
        id={mobileDialogId}
        aria-labelledby={`${mobileDialogId}-title`}
        onClose={() => setMobileOpen(false)}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-epic-bg text-white"
      >
        {mobileOpen && (
          <>
            <div className="flex h-[72px] items-center justify-between gap-3 border-b border-white/10 px-5">
              <Link to="/" onClick={closeMobileMenu} className="text-xl font-black tracking-tight">
                {t("STORE")}
              </Link>
              <div className="flex items-center gap-1">
                {mobileDownload}
                <button autoFocus type="button" aria-label={t("Close menu")} onClick={closeMobileMenu} className="grid size-11 place-items-center rounded-lg hover:bg-white/10">
                  <X />
                </button>
              </div>
            </div>
            <div className="mx-auto flex max-w-xl flex-col px-5 pt-4 pb-8">
              <div className="flex items-center justify-end gap-2">
                <LanguageMenu />
                <AccountMenu compact onSelect={closeMobileMenu} />
              </div>
              <h2 id={`${mobileDialogId}-title`} className="mt-7 text-3xl font-bold tracking-tight">
                {t("Menu")}
              </h2>
              <nav className="mt-5 grid gap-2">
                <Link to="/support" onClick={closeMobileMenu} className="rounded-lg bg-white/5 px-4 py-4 hover:bg-white/10">
                  {t("Support")}
                </Link>
                <Link to="/distribute" onClick={closeMobileMenu} className="flex items-center justify-between rounded-lg bg-white/5 px-4 py-4 hover:bg-white/10">
                  {t("Distribute")}
                  <ChevronRight size={18} className="text-white/60" />
                </Link>
              </nav>
            </div>
          </>
        )}
      </dialog>
    </header>
  );
}

export default Header;
