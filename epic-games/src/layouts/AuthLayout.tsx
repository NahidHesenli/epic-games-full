import MediaImage from "../components/MediaImage/MediaImage";
import { Link, Outlet } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import epicLogo from "../assets/images/epic-logo.svg";
import { useLanguage } from "../i18n/language";

function AuthLayout() {
  const { t } = useLanguage();
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#101014] px-4 py-20 text-white">
      <Link to="/" className="absolute left-6 top-6 flex items-center gap-2 transition-colors hover:text-white">
        <ArrowLeft size={18} />
        {t("Back to Store")}
      </Link>
      <main className="w-full max-w-[460px] rounded-2xl border border-white/5 shadow-2xl sm:px-10">
        <div className="mb-8 flex justify-center">
          <Link to="/" aria-label={t("Epic Games Store home")}>
            <MediaImage src={epicLogo} alt="Epic Games" className="h-16 w-auto" />
          </Link>
        </div>
        <Outlet />
      </main>
    </div>
  );
}

export default AuthLayout;
