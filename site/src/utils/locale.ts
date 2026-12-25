import en from "@/locales/en.json";
import fr from "@/locales/fr.json";
import { typeset } from "@/utils/typography";

type Texts = typeof en;
export type Messages = Omit<Texts, "story"> & {
  story: Omit<Texts["story"], "paragraphs"> & { paragraphs: string[] };
};
export type Locale = "en" | "fr";

/** La première est servie à la racine du site, les autres dans leur dossier. */
export const LOCALES: Locale[] = ["en", "fr"];

function typesetAll<T>(value: T, locale: Locale): T {
  return JSON.parse(JSON.stringify(value), (_, child: unknown) =>
    typeof child === "string" ? typeset(child, locale) : child
  );
}

export const MESSAGES: Record<Locale, Messages> = {
  en: typesetAll(en, "en"),
  fr: typesetAll(fr, "fr"),
};

export function pathOf(locale: Locale) {
  return locale === LOCALES[0] ? "" : `${locale}/`;
}

export function localeOfPath(pathname: string): Locale {
  return LOCALES.find(locale => pathname.includes(`/${locale}/`)) ?? LOCALES[0];
}

export function otherLocale(locale: Locale): Locale {
  return locale === "en" ? "fr" : "en";
}

export function urlOf(locale: Locale) {
  return `${import.meta.env.BASE_URL}${pathOf(locale)}`;
}
