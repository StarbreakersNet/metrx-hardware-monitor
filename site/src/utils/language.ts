import { LOCALES, type Locale } from "@/utils/locale";

const STORAGE_KEY = "metrx-language";

// Recopiée en texte dans la page, avant tout affichage : elle ne peut utiliser que ses paramètres
export function openPreferredPage(storageKey: string, home: string, locales: string[]) {
  const others = locales.slice(1);
  let picked: string | null = null;
  try {
    picked = localStorage.getItem(storageKey);
  } catch {
    // Stockage bloqué par le navigateur
  }
  const known = [picked ?? "", ...navigator.languages.map(language => language.split("-")[0])];
  const preferred = known.find(language => locales.includes(language)) ?? "";
  // Sans stockage, seule la page d'origine dit que la langue principale vient d'être choisie
  const isJustPicked = others.some(locale =>
    document.referrer.startsWith(`${location.origin}${home}${locale}/`)
  );
  if (others.includes(preferred) && !isJustPicked) {
    document.documentElement.style.visibility = "hidden";
    location.replace(`${home}${preferred}/${location.search}${location.hash}`);
  }
}

export function openPreferredPageScript() {
  const values = [STORAGE_KEY, import.meta.env.BASE_URL, LOCALES].map(value =>
    JSON.stringify(value)
  );
  return `(${openPreferredPage})(${values.join(", ")})`;
}

export function rememberLanguage(locale: Locale) {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Stockage bloqué par le navigateur : le lien ouvre quand même la page
  }
}
