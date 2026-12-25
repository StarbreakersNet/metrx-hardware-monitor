import { inject, provide, type InjectionKey } from "vue";
import { MESSAGES, type Locale, type Messages } from "@/utils/locale";

interface Site {
  locale: Locale;
  text: Messages;
}

const SITE: InjectionKey<Site> = Symbol("site");

export function provideSite(locale: Locale) {
  const site: Site = { locale, text: MESSAGES[locale] };
  provide(SITE, site);
  return site;
}

export function useSite() {
  return inject(SITE)!;
}
