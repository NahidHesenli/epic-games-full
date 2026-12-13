import { createContext, useContext } from "react";

export type Language = "en" | "es" | "tr";
export type Translate = (message: string, values?: Record<string, string | number>) => string;

export const LanguageContext = createContext<{
  language: Language;
  setLanguage: (language: Language) => void;
  t: Translate;
}>({ language: "en", setLanguage: () => {}, t: (message) => message });

export const useLanguage = () => useContext(LanguageContext);
