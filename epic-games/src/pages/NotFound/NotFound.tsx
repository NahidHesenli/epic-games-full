import { useState, useId } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { useLanguage } from "../../i18n/language";

function RobotIcon() {
  const gradientId = useId();

  const gradient = `url(#${gradientId})`;

  return (
    <svg viewBox="0 0 160 150" className="h-[125px] w-[145px] sm:h-[145px] sm:w-[165px]" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ff686b" />
          <stop offset="100%" stopColor="#ffd09a" />
        </linearGradient>
      </defs>
      <rect x="30" y="40" width="100" height="95" rx="26" stroke={gradient} strokeWidth="9" />
      <path d="M50 20 L70 40 M110 20 L90 40" stroke={gradient} strokeWidth="9" strokeLinecap="round" />
      <path d="M12 76 V99 M148 76 V99" stroke={gradient} strokeWidth="9" strokeLinecap="round" />
      <circle cx="61" cy="74" r="9" fill={gradient} />
      <circle cx="99" cy="74" r="9" fill={gradient} />
      <rect x="71" y="94" width="18" height="24" rx="9" fill={gradient} />
    </svg>
  );
}

function NotFound() {
  const { t } = useLanguage();
  const [search, setSearch] = useState("");

  const navigate = useNavigate();

  return (
    <div className="w-full bg-epic-bg">
      <div
        className="relative px-5 pb-24 pt-7"
        style={{
          background: `
                        linear-gradient(
                            180deg,
                            rgba(48, 13, 105, 0.85),
                            #101014
                        )
                    `
        }}>
        <form
          onSubmit={(event) => {
            event.preventDefault();

            if (!search.trim()) return;

            navigate(`/support?q=${encodeURIComponent(search.trim())}#topics`);
          }}
          className="mx-auto flex h-12 max-w-[900px] items-center px-5 focus-within:border-white">
          <Search size={19} className="text-white/50" />
          <input type="text" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("Search support...")} aria-label={t("Search support")} className="w-full bg-transparent text-sm outline-none placeholder:text-white/50" />
        </form>
      </div>
      <section className="mx-auto flex min-h-[520px] max-w-[720px] flex-col items-center px-6 pb-28 pt-5 text-center">
        <RobotIcon />
        <h1 className="mt-10 text-3xl font-bold tracking-tight sm:text-[36px]">{t("Page not found")}</h1>
        <p className="mt-6 max-w-[650px] text-base leading-8 text-white/60 sm:text-lg">{t("The page you were looking for was not found. Please verify the link/URL or try starting back at our home page.")}</p>
        <Link to="/" className="mt-12 flex min-h-[54px] w-full max-w-[640px] items-center justify-center rounded-lg bg-[#26bbff] font-semibold text-black hover:bg-[#76d5f7]">
          {t("Go to the home page")}
        </Link>
      </section>
    </div>
  );
}

export default NotFound;
