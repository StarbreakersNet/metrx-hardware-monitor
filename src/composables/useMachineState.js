import { formatValue } from "@/appUtils";
import { getChartEntries, getVisibleEntries } from "@/models/chartEntries";
import { UNITS } from "@/models/units";
import { useSystemStore } from "@/stores/system";
import { useUserStore } from "@/stores/user";
import { createSharedState } from "@/composables/sharedState";
import { computed, onScopeDispose, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

// Ce qui mérite une phrase, du plus urgent au moins urgent. L'horloge et les ventilateurs n'y sont
// pas : les voir au maximum est normal (et l'horloge reste figée au maximum sous Windows).
const SENTENCES = ["temperature", "vramUsage", "usage#ram", "usage", "power"];
// Un seuil doit rester dépassé ce temps avant de changer la phrase, et elle ne clignote pas
const SETTLE_DELAY = 2500;
const BUSY_USAGE = 35;

function getSentenceRank(entry) {
  const exact = SENTENCES.indexOf(entry.id);

  return exact >= 0 ? exact : SENTENCES.indexOf(entry.titleKey);
}

/**
 * État de la machine en une phrase, d'après les seuils choisis par l'utilisateur et les seules
 * tuiles affichées. `focus` : la tuile que l'œil de la puce regarde.
 */
function createMachineState() {
  const system = useSystemStore();
  const user = useUserStore();
  const { t } = useI18n();

  const entries = computed(() =>
    getVisibleEntries(
      getChartEntries(system.metrics, {
        cpuInfo: system.info.cpu,
        cpuPeakClock: system.cpuPeakClock,
      }),
      user.settings.chartsHidden
    ).filter(entry => entry.available)
  );

  function getLevel(entry) {
    const config =
      user.settings.chartsSettings.find(chart => chart.id === entry.id) ??
      user.settings.chartsDefault;
    const percent = (entry.value / entry.max) * 100;

    if (!Number.isFinite(percent) || percent < config.warningThreshold) {
      return "normal";
    }
    return percent > config.dangerThreshold ? "error" : "warning";
  }

  const alerts = computed(() =>
    entries.value
      .filter(entry => getSentenceRank(entry) >= 0 && getLevel(entry) !== "normal")
      .sort((first, second) => getSentenceRank(first) - getSentenceRank(second))
  );

  const alertId = ref(null);
  let timer = null;

  watch(
    () => alerts.value[0]?.id ?? null,
    id => {
      clearTimeout(timer);
      timer = setTimeout(() => (alertId.value = id), SETTLE_DELAY);
    },
    { immediate: true }
  );
  onScopeDispose(() => clearTimeout(timer));

  const alert = computed(() => entries.value.find(entry => entry.id === alertId.value));
  const level = computed(() => (alert.value ? getLevel(alert.value) : "normal"));

  function formatShort(value, unit) {
    const isRounded = [UNITS.PERCENT, UNITS.CELSIUS, UNITS.WATT].includes(unit);

    return formatValue({ value, unit, showUnit: true, precision: isRounded ? 0 : 1 });
  }

  const sentence = computed(() => {
    if (!alert.value) {
      return t("state.calm");
    }

    const { titleKey, group, unit, value } = alert.value;

    return t(`state.${titleKey}_${group.split("#")[0]}`, { value: formatShort(value, unit) });
  });

  /** « Puissance GPU 207 W » */
  function describe({ titleKey, description, unit, value }) {
    const title = t(`charts.titles.${titleKey}`);
    const name = titleKey === "vramUsage" ? title : `${title} ${description}`;

    return `${name.charAt(0).toLowerCase()}${name.slice(1)} ${formatShort(value, unit)}`;
  }

  const machine = computed(() => {
    const cpu = system.info.cpu;
    const memory = system.metrics.mem?.total;

    return [
      [cpu?.manufacturer, cpu?.brand].filter(Boolean).join(" "),
      ...(system.metrics.gpu ?? []).map(controller => controller.model),
      memory && formatValue({ value: memory, unit: UNITS.BYTES, showUnit: true, precision: 0 }),
    ].filter(Boolean);
  });

  // Les autres seuils dépassés, sinon les composants de la machine
  const detail = computed(() => {
    // La phrase attend qu'un seuil reste dépassé : la liste suit
    const others = level.value === "normal" ? "" : alerts.value.slice(1).map(describe).join(", ");

    return others ? t("state.also", { list: others }) : machine.value.join(" · ");
  });

  const focus = computed(() => {
    if (alert.value) {
      return alert.value.id;
    }

    const busiest = entries.value
      .filter(entry => entry.unit === UNITS.PERCENT && entry.titleKey === "usage")
      .sort((first, second) => second.value - first.value)[0];

    return busiest?.value > BUSY_USAGE ? busiest.id : null;
  });

  return { sentence, detail, level, focus };
}

export const useMachineState = createSharedState(createMachineState);
