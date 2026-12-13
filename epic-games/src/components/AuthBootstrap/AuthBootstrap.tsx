import { useEffect, useRef } from "react";
import type { PropsWithChildren } from "react";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { restoreSession } from "../../app/store";
import { useLanguage } from "../../i18n/language";

function AuthBootstrap({ children }: PropsWithChildren) {
  const { t } = useLanguage();
  const dispatch = useAppDispatch();
  const started = useRef(false);
  const initialized = useAppSelector((state) => state.auth.isInitialized);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void dispatch(restoreSession());
  }, [dispatch]);

  if (!initialized) {
    return <div className="flex min-h-screen items-center justify-center bg-[#101014] text-sm text-white/60">{t("Restoring your session...")}</div>;
  }

  return children;
}

export default AuthBootstrap;
