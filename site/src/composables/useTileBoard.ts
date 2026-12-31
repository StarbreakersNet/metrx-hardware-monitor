import { computed, reactive, ref } from "vue";
import { spansOf } from "@/utils/dashboard/layout";
import type { TileKey } from "@/utils/dashboard/samples";

const NARROW_COLUMNS = 2;
const FITTED_ROWS = 3;
const MAX_COLUMNS = 4;
const HIDDEN_AT_FIRST: TileKey[] = ["videoMemory", "gpuPower", "cpuClock", "gpuClock"];

/** Ce qu'on peut faire du tableau de bord : ranger, agrandir, masquer, fusionner, changer de thème. */
export function useTileBoard() {
  const order = ref<TileKey[]>([
    "cpuTemperature",
    "gpuTemperature",
    "memory",
    "cpuUsage",
    "gpuUsage",
    "gpuFan",
    "videoMemory",
    "gpuPower",
    "cpuClock",
    "gpuClock",
  ]);
  const hidden = reactive(new Set(HIDDEN_AT_FIRST));
  const columns = ref(3);
  const wide = reactive(new Set<TileKey>());
  const isFitted = ref(false);
  const isMerged = ref(false);
  const isDark = ref(false);

  const shown = computed(() =>
    order.value.filter(key => !hidden.has(key) && !(isMerged.value && key === "videoMemory"))
  );

  const widths = computed(() => shown.value.map(key => (wide.has(key) ? 2 : 1)));
  const shownColumns = computed(() => {
    const places = widths.value.reduce((sum, width) => sum + width, 0);
    const needed = isFitted.value ? Math.ceil(places / FITTED_ROWS) : 0;
    return Math.min(MAX_COLUMNS, Math.max(columns.value, needed));
  });
  const spans = computed(() => spansOf(widths.value, shownColumns.value));
  const narrowSpans = computed(() => spansOf(widths.value, NARROW_COLUMNS));

  function moveTo(key: TileKey, index: number) {
    const other = shown.value[index];
    if (other && other !== key) {
      const target = order.value.indexOf(other);
      const rest = order.value.filter(item => item !== key);
      rest.splice(target, 0, key);
      order.value = rest;
    }
  }

  function toggleTile(key: TileKey) {
    if (key === "videoMemory") {
      isMerged.value = false;
    }
    if (hidden.has(key)) {
      hidden.delete(key);
    } else {
      hidden.add(key);
    }
  }

  function toggleWidth(key: TileKey) {
    if (wide.has(key)) {
      wide.delete(key);
    } else {
      wide.add(key);
    }
  }

  function setMerged(value: boolean) {
    isMerged.value = value;
    if (value) {
      hidden.delete("memory");
    }
  }

  /** Ce que la démonstration montre toute seule, dans l'ordre. */
  const showcase = [
    () => moveTo("gpuTemperature", 0),
    () => wide.add("gpuTemperature"),
    () => setMerged(true),
    () => {
      hidden.delete("gpuPower");
      hidden.delete("gpuClock");
    },
    () => (isFitted.value = true),
    () => (isDark.value = true),
    () => moveTo("memory", 0),
    () => {
      hidden.add("gpuPower");
      hidden.add("gpuClock");
    },
    () => setMerged(false),
    () => wide.delete("gpuTemperature"),
    () => {
      isFitted.value = false;
      isDark.value = false;
    },
    () => moveTo("cpuTemperature", 0),
  ];

  return {
    hidden,
    columns,
    wide,
    isFitted,
    isMerged,
    isDark,
    shown,
    shownColumns,
    spans,
    narrowSpans,
    showcase,
    moveTo,
    toggleTile,
    toggleWidth,
    setMerged,
  };
}
