import en from "../../../locales/en.json";
import fr from "../../../locales/fr.json";
import type { Locale } from "@/utils/locale";
import { typeset } from "@/utils/typography";

type Value = string | Record<Locale, string>;

/** Les textes de l'app elle-même : le mur montre les mêmes noms que sa page Données. */
const APP_LABELS: Record<Locale, Record<string, Record<string, string>>> = {
  en: en.app.stats.fields,
  fr: fr.app.stats.fields,
};

/** Un exemple de machine, écrit à la française. */
const VALUES: Record<string, Record<string, Value>> = {
  cpu: {
    manufacturer: "AMD",
    brand: "Ryzen 7 7800X3D",
    family: "25",
    stepping: "2",
    speed: "4,2 GHz",
    speedMax: "5 GHz",
    cores: "16",
    physicalCores: "8",
    socket: "AM5",
    virtualization: { fr: "Oui", en: "Yes" },
    cache_l1d: "256 Ko",
    cache_l1i: "256 Ko",
    cache_l2: "8 Mo",
    cache_l3: "96 Mo",
  },
  currentLoad: {
    currentLoad: "34 %",
    currentLoadUser: "29 %",
    currentLoadSystem: "5 %",
    currentLoadIdle: "66 %",
    avgLoad: "2,1",
  },
  cpuTemperature: {
    main: "64 °C",
    max: "71 °C",
  },
  cpuCurrentSpeed: {
    avg: "4,6 GHz",
    min: "3,9 GHz",
    max: "5 GHz",
  },
  gpu: {
    vendor: "NVIDIA",
    model: "GeForce RTX 4070",
    bus: "PCIe",
    driverVersion: "566.36",
    utilizationGpu: "96 %",
    temperatureGpu: "74 °C",
    memoryTotal: "12 Go",
    memoryUsed: "9,4 Go",
    memoryFree: "2,6 Go",
    clockCore: "2,5 GHz",
    clockMemory: "10,5 GHz",
    powerDraw: "191 W",
    powerLimit: "200 W",
    fanSpeed: "58 %",
  },
  mem: {
    total: "32 Go",
    used: "21,3 Go",
    active: "14,1 Go",
    available: "17,9 Go",
    free: "10,7 Go",
    buffcache: "7,2 Go",
    cached: "6,8 Go",
    swaptotal: "8 Go",
    swapused: "0,4 Go",
    swapfree: "7,6 Go",
  },
  time: {
    uptime: { fr: "2 j 4 h 12 min", en: "2 d 4 h 12 min" },
    timezone: "UTC+1",
    timezoneName: "Europe/Paris",
  },
};

export interface HardwareReading {
  key: string;
  label: string;
  value: string;
}

/** Mélange toujours pareil, pour que les composants se répondent sur le mur. */
function shuffleRank(text: string) {
  return [...text].reduce((rank, letter) => (rank * 31 + letter.charCodeAt(0)) % 9973, 7);
}

function inLocale(value: Value, locale: Locale) {
  if (typeof value !== "string") {
    return value[locale];
  }
  if (locale === "fr") {
    return value;
  }
  return value.replace(/(\d),(\d)/, "$1.$2").replace(/ ([KMG])o$/, " $1B");
}

export function hardwareReadings(locale: Locale): HardwareReading[] {
  return Object.entries(VALUES)
    .flatMap(([group, values]) =>
      Object.entries(values).map(([field, value]) => ({
        key: `${group}.${field}`,
        label: APP_LABELS[locale][group][field],
        value: typeset(inLocale(value, locale), locale),
      }))
    )
    .sort((a, b) => shuffleRank(a.key) - shuffleRank(b.key));
}

function simplify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function matches({ key, label }: HardwareReading, query: string) {
  return simplify(`${label} ${key}`).includes(simplify(query.trim()));
}
