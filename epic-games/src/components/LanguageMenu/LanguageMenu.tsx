import { useEffect, useId, useRef, useState } from "react";
import { Globe } from "lucide-react";
import { useLanguage, type Language } from "../../i18n/language";

const languages: { label: string; code?: Language }[] = [
  { label: "English", code: "en" },
  { label: "Deutsch" },
  { label: "Español", code: "es" },
  { label: "Français" },
  { label: "Italiano" },
  { label: "Polski" },
  { label: "Português" },
  { label: "Русский" },
  { label: "Türkçe", code: "tr" },
  { label: "日本語" },
  { label: "한국어" },
  { label: "简体中文" }
];

export default function LanguageMenu() {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;

    const handlePointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        if (rootRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button ref={triggerRef} type="button" aria-label={t("Select language")} aria-expanded={open} aria-controls={listId} onClick={() => setOpen((current) => !current)} className="flex h-10 w-10 items-center justify-center rounded-lg text-[#bcbcc0] transition-colors hover:bg-white/10 hover:text-white">
        <Globe size={21} strokeWidth={1.7} />
      </button>
      {open && (
        <div id={listId} className="absolute right-0 top-full z-10 mt-4 max-h-[calc(100dvh-6rem)] w-48 overflow-y-auto rounded-xl border border-white/10 bg-[#202024] p-2 shadow-2xl animate-menu-in">
          {languages.map(({ code, label }) => (
            <button
              key={label}
              type="button"
              lang={code}
              aria-pressed={code ? language === code : undefined}
              onClick={() => {
                if (code) setLanguage(code);
                setOpen(false);
                triggerRef.current?.focus();
              }}
              className={`block w-full cursor-pointer rounded-md px-4 py-2.5 text-left text-sm transition-colors hover:bg-white/10 ${language === code ? "bg-white/5 font-semibold text-white" : "text-gray-400"}`}>
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
