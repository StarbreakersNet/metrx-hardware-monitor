import type { Locale } from "@/utils/locale";

const NBSP = "\u00a0";

/** Espaces insécables : avant la ponctuation double en français, et entre un nombre et son unité. */
export function typeset(text: string, locale: Locale) {
  const spaced = text.replace(/(\d) (°C|Go|GB)/g, `$1${NBSP}$2`);
  if (locale === "fr") {
    return spaced.replace(/ ([:?!»%])/g, `${NBSP}$1`).replace(/« /g, `«${NBSP}`);
  }
  return spaced;
}

export function formatNumber(value: number, decimals: number, locale: Locale) {
  const text = value.toFixed(decimals);
  return locale === "fr" ? text.replace(".", ",") : text;
}
