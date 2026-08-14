"use client";

import { createContext, useContext, useState, useTransition } from "react";
import { dictionaries, type Lang, type Dict } from "./dictionary";
import { setLanguageAction } from "@/lib/actions/i18n";

interface LanguageContextValue {
  lang: Lang;
  dict: Dict;
  setLang: (lang: Lang) => void;
  pending: boolean;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({
  initialLang,
  children,
}: {
  initialLang: Lang;
  children: React.ReactNode;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [pending, start] = useTransition();

  const setLang = (next: Lang) => {
    setLangState(next);
    start(() => setLanguageAction(next));
  };

  return (
    <LanguageContext.Provider value={{ lang, dict: dictionaries[lang], setLang, pending }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useTranslation must be used within LanguageProvider");
  return ctx;
}
