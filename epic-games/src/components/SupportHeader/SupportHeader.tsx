import MediaImage from "../MediaImage/MediaImage";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Menu, X } from "lucide-react";
import AccountMenu from "../AccountMenu/AccountMenu";
import LanguageMenu from "../LanguageMenu/LanguageMenu";
import epicLogo from "../../assets/images/epic-logo.svg";
import { useAppSelector } from "../../app/hooks";
import { useLanguage } from "../../i18n/language";

const dropdowns = [
  {
    label: "Explore Topics",
    items: [
      { label: "Accounts", path: "/support?category=Accounts#topics" },
      { label: "Games", path: "/support?category=Games#topics" },
      { label: "Payments", path: "/support?category=Payments#topics" },
      { label: "Security", path: "/support?category=Security#topics" }
    ]
  },
  {
    label: "Games",
    items: [
      { label: "Fortnite", path: "/game/fortnite" },
      { label: "Rocket League", path: "/game/rocket-league" },
      { label: "Fall Guys", path: "/game/fall-guys" }
    ]
  }
];

function SupportHeader() {
  const { t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAdmin = useAppSelector(({ auth }) => auth.isAuthenticated && auth.user?.roles?.includes("Admin"));

  return (
    <header className="relative z-50 w-full bg-[#191128] text-white">
      <div className="flex h-[72px] items-center gap-8 px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2">
          <MediaImage src={epicLogo} alt="Epic Games" className="h-9 w-auto" />
          <ChevronDown size={13} className="text-white/60" />
        </Link>
        <Link to="/support" className="text-2xl font-bold">
          {t("Support")}
        </Link>
        <nav className="hidden items-center gap-7 lg:flex">
          {dropdowns.map((group) => (
            <div key={group.label} className="group relative py-6">
              <button type="button" className="flex items-center gap-1 text-sm font-medium text-white/85 hover:text-white">
                {t(group.label)}
                <ChevronDown size={14} />
              </button>
              <div className="invisible absolute left-0 top-full w-52 rounded-xl border border-white/10 bg-[#241935] p-2 opacity-0 shadow-2xl transition group-hover:visible group-hover:opacity-100">
                {group.items.map((item) => (
                  <Link key={item.label} to={item.path} className="block rounded-lg px-4 py-3 text-sm text-white/75 hover:bg-white/10 hover:text-white">
                    {t(item.label)}
                  </Link>
                ))}
              </div>
            </div>
          ))}
          <a href="https://status.epicgames.com" target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-white/85 hover:text-white">
            {t("Server Status")}
          </a>
        </nav>
        <div className="ml-auto flex items-center gap-4">
          <LanguageMenu />
          <div className="hidden sm:block">
            <AccountMenu />
          </div>
          {isAdmin && <Link to="/admin" className="hidden rounded-lg border border-epic-blue/40 px-3 py-2 text-sm font-semibold text-epic-blue hover:bg-epic-blue/10 lg:block">{t("Admin")}</Link>}
          <a href="https://launcher-public-service-prod06.ol.epicgames.com/launcher/api/installer/download/EpicGamesLauncherSetup-x86_64.exe?trackingId=2ac4ee3486b54c418eb032c50815f059" target="_blank" rel="noopener noreferrer" className="hidden rounded-lg bg-[#26bbff] px-4 py-2.5 text-sm font-semibold text-black hover:bg-white/90 md:block">
            {t("Download")}
          </a>
          <button type="button" aria-label={t("Toggle support navigation")} aria-expanded={mobileOpen} onClick={() => setMobileOpen((open) => !open)} className="rounded-lg p-2 hover:bg-white/10 lg:hidden">
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>
      {mobileOpen && (
        <div className="absolute left-0 top-full flex w-full flex-col border-t border-white/10 bg-[#191128] p-4 shadow-xl lg:hidden">
          {dropdowns
            .flatMap((group) => group.items)
            .map((item) => (
              <Link key={item.path} to={item.path} onClick={() => setMobileOpen(false)} className="rounded-lg px-4 py-3 text-sm hover:bg-white/10">
                {t(item.label)}
              </Link>
            ))}
          <a href="https://status.epicgames.com" target="_blank" rel="noopener noreferrer" className="px-4 py-3 text-sm">
            {t("Server Status")}
          </a>
          <AccountMenu />
          {isAdmin && <Link to="/admin" onClick={() => setMobileOpen(false)} className="rounded-lg px-4 py-3 font-semibold text-epic-blue hover:bg-white/10">{t("Admin")}</Link>}
        </div>
      )}
    </header>
  );
}

export default SupportHeader;
