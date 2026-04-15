import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import * as Localization from "expo-localization";
import en from "@/lib/messages/en.json";
import es from "@/lib/messages/es.json";

const deviceLocale = Localization.getLocales()[0]?.languageCode ?? "en";
const defaultLang = deviceLocale === "es" ? "es" : "en";

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    es: { translation: es },
  },
  lng: defaultLang,
  fallbackLng: "en",
  interpolation: {
    escapeValue: false,
  },
  compatibilityJSON: "v4",
});

export default i18n;
