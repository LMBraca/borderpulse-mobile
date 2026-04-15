import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { setSavedLocale } from "@/lib/storage";

export function useLocale() {
  const { i18n } = useTranslation();

  const locale = i18n.language;

  const setLocale = useCallback(
    async (lang: string) => {
      await i18n.changeLanguage(lang);
      await setSavedLocale(lang);
    },
    [i18n]
  );

  return { locale, setLocale };
}
