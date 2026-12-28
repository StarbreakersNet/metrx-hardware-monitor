import { formatValue } from "@/appUtils";
import { createSharedState } from "@/composables/sharedState";
import { useSettled } from "@/composables/useSettled";
import { getChartEntries, getVisibleEntries } from "@/models/chartEntries";
import {
  getAlerts,
  getComponentNames,
  getLevel,
  getMachineEntries,
  LEVELS,
} from "@/models/machineState";
import { UNITS } from "@/models/units";
import { useRemoteStore } from "@/stores/remote";
import { useSystemStore } from "@/stores/system";
import { useUserStore } from "@/stores/user";
import { computed } from "vue";
import { useI18n } from "vue-i18n";

const LOCAL = "local";
const SETTLE_DELAY = 2500;
const BUSY_USAGE = 35;

/**
 * État de cette machine et des autres Metrx, pour la puce et sa bulle.
 *
 * - `machines` : une entrée par machine, celle-ci en premier : { id, name, isRemote, online, level,
 *   sentence, others (autres seuils dépassés : { id, label }), hardware (liste de composants) } ;
 * - `level` : le plus grave de tous ;
 * - `focus` : id de la tuile que l'œil de la puce regarde, ou `null`.
 */
function createMachineState() {
  const system = useSystemStore();
  const remote = useRemoteStore();
  const user = useUserStore();
  const { t } = useI18n();

  const entries = computed(() =>
    getVisibleEntries(
      [
        ...getChartEntries(system.metrics, {
          cpuInfo: system.info.cpu,
          cpuPeakClock: system.cpuPeakClock,
        }),
        ...remote.entries,
      ],
      user.settings.chartsHidden
    )
  );

  const sources = computed(() => [
    {
      id: LOCAL,
      name: t("probes.thisMachine"),
      online: true,
      cpu: system.info.cpu,
      metrics: system.metrics,
      entries: getMachineEntries(entries.value, null),
    },
    ...remote.machines.map(({ id, name, status }) => {
      const metrics = remote.metrics[id] ?? remote.snapshots[id] ?? {};

      return {
        id,
        name,
        status,
        online: status === "online",
        sharesNothing: remote.sharesNothing({ id, status }),
        cpu: metrics.cpu,
        metrics,
        entries: getMachineEntries(entries.value, id),
      };
    }),
  ]);

  const alerts = computed(() =>
    Object.fromEntries(
      sources.value.map(machine => [machine.id, getAlerts(machine.entries, user.settings)])
    )
  );
  const mainAlertIds = useSettled(
    () => Object.fromEntries(sources.value.map(({ id }) => [id, alerts.value[id][0]?.id ?? null])),
    SETTLE_DELAY
  );

  function formatShort({ value, unit }) {
    const isRounded = [UNITS.PERCENT, UNITS.CELSIUS, UNITS.WATT].includes(unit);

    return formatValue({ value, unit, showUnit: true, precision: isRounded ? 0 : 1 });
  }

  function getSentence(machine, alert) {
    if (!machine.online) {
      return t(`remote.status.${machine.status}`);
    }
    if (machine.sharesNothing) {
      return t("remote.sharesNothing");
    }
    if (!alert) {
      return t("state.calm");
    }
    return t(`state.${alert.titleKey}_${alert.group.split("#")[0]}`, {
      value: formatShort(alert),
    });
  }

  /** « Puissance GPU 207 W » */
  function describe(entry) {
    const title = t(`charts.titles.${entry.titleKey}`);
    const name = entry.titleKey === "vramUsage" ? title : `${title} ${entry.description}`;

    return `${name} ${formatShort(entry)}`;
  }

  function getHardware({ cpu, metrics }) {
    const memory = metrics.mem?.total;

    return [
      ...getComponentNames(cpu, metrics.gpu),
      memory && formatValue({ value: memory, unit: UNITS.BYTES, showUnit: true, precision: 0 }),
    ].filter(Boolean);
  }

  const machines = computed(() =>
    sources.value.map(machine => {
      const alert = machine.entries.find(
        ({ id, value }) => id === mainAlertIds[machine.id] && value !== null
      );
      const others = alert ? alerts.value[machine.id].filter(({ id }) => id !== alert.id) : [];
      const currentLevel = alert ? getLevel(alert, user.settings) : "normal";

      return {
        id: machine.id,
        name: machine.name,
        isRemote: machine.id !== LOCAL,
        online: machine.online,
        alertId: alert?.id ?? null,
        // Repassée sous le seuil il y a un instant : la phrase est encore là, sa couleur aussi
        level: alert && currentLevel === "normal" ? "warning" : currentLevel,
        sentence: getSentence(machine, alert),
        others: others.map(entry => ({ id: entry.id, label: describe(entry) })),
        hardware: getHardware(machine),
      };
    })
  );

  const worst = computed(() =>
    machines.value.reduce((current, machine) =>
      LEVELS.indexOf(machine.level) > LEVELS.indexOf(current.level) ? machine : current
    )
  );
  const level = computed(() => worst.value.level);

  const focus = computed(() => {
    if (worst.value.alertId) {
      return worst.value.alertId;
    }

    const busiest = entries.value
      .filter(entry => entry.unit === UNITS.PERCENT && entry.titleKey === "usage")
      .sort((first, second) => second.value - first.value)[0];

    return busiest?.value > BUSY_USAGE ? busiest.id : null;
  });

  return { machines, level, focus };
}

export const useMachineState = createSharedState(createMachineState);
