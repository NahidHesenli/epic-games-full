import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { useLanguage } from "../../i18n/language";

export default function GamePageHeading({ title, slug, children }: { title: string; slug: string; children?: ReactNode }) {
  const { t } = useLanguage();
  const overview = `/game/${slug}`;
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex min-h-11 items-center gap-2 border-b-2 px-1 text-sm font-medium transition-colors sm:text-base ${isActive ? "border-sky-300 text-sky-200" : "border-transparent text-white/65 hover:text-white"}`;

  return (
    <>
      <header className="mb-4 sm:mb-5">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl xl:text-5xl">{title}</h1>
        {children}
      </header>
      <nav aria-label={t("Game sections")} className="sticky top-[76px] z-30 mb-5 flex items-center gap-6 border-b border-white/10 bg-epic-bg py-1 sm:mb-7 md:top-20 xl:top-24">
        <NavLink className={linkClass} to={overview} end>
          {t("Overview")}
        </NavLink>
        <NavLink className={linkClass} to={`${overview}/achievements`}>
          {t("Achievements")}
        </NavLink>
      </nav>
    </>
  );
}
