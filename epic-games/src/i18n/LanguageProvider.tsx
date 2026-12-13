import { useEffect, useState, type ReactNode } from "react";
import { LanguageContext, type Language, type Translate } from "./language";
import { messages } from "./messages";

const storageKey = "epic-games-language";

function initialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(storageKey);
    if (saved === "es" || saved === "tr") return saved;
  } catch {
    // The current session can still switch languages if storage is unavailable.
  }
  return "en";
}

export default function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(initialLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      window.localStorage.setItem(storageKey, language);
    } catch {
      // Keep the selection in memory for this session.
    }
  }, [language]);

  const t: Translate = (message, values) => {
    const translations = messages.get(message);
    const text = (language === "en" ? message : translations?.[language]) ?? message;
    return values ? text.replace(/\{(\w+)\}/g, (token, name) => String(values[name] ?? token)) : text;
  };

  return <LanguageContext.Provider value={{ language, setLanguage, t }}>{children}</LanguageContext.Provider>;
}
