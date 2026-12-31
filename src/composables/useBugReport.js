import { getOsLabel } from "@/api/app";
import { ISSUE_TEMPLATE_LANGUAGES, REPOSITORY_URL } from "@/models/repository";
import { useSystemStore } from "@/stores/system";
import { computed } from "vue";
import { useI18n } from "vue-i18n";

/** Adresse du formulaire de bug : langue de l'app (anglais à défaut), version et OS pré-remplis */
export function useBugReport() {
  const system = useSystemStore();
  const { locale } = useI18n();

  const bugReportUrl = computed(() => {
    const language = ISSUE_TEMPLATE_LANGUAGES.includes(locale.value) ? locale.value : "en";
    const params = new URLSearchParams({
      template: `bug_report_${language}.yml`,
      version: system.app.version,
      os: getOsLabel(),
    });

    return `${REPOSITORY_URL}/issues/new?${params}`;
  });

  return { bugReportUrl };
}
