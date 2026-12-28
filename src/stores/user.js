import { getAppInfo } from "@/api/app";
import { getDesktopSettings, onDesktopSettingChanged, setDesktopSetting } from "@/api/desktop";
import { defineStore } from "pinia";
import { computed, reactive, watch } from "vue";

let desktopListenerRegistered = false;

function getDefaultUserSettings() {
  return {
    theme: "system",
    osTheme: null,
    autoUpdate: false,
    updateChannel: getDefaultUpdateChannel(),
    nodeFrequency: 1000,
    chartFrequency: 1000,
    chartColumns: 2,
    chartHeight: 10,
    // Les tuiles se partagent la hauteur de la fenêtre, au lieu de `chartHeight`
    chartDashboard: false,
    chartBufferSize: 5,
    chartAnimation: false,
    chartCursorSync: false,
    showMenuLabels: false,
    showSideMenu: false,
    sideMenuCollapsed: true,
    showChartTitle: true,
    showXLabel: false,
    chartsDefault: {
      warningThreshold: 75,
      dangerThreshold: 90,
      showValue: true,
      showGraph: true,
      showAverage: true,
      showMinMax: true,
      showThresholds: false,
    },
    chartsSettings: [],
    chartsOrder: {},
    // Place prise par une tuile dans la grille : id → { columns, rows }. Une case par défaut
    chartsSizes: {},
    chartsMerged: {},
    chartsColors: {},
    // Couleurs choisies pour les autres Metrx : id de la machine → couleur (voir useMachineColors)
    machinesColors: {},
    // Tuiles masquées (page Sondes) : id → true. Toutes sont visibles par défaut, sauf celles dont
    // la machine ne remonte pas la valeur
    chartsHidden: {},
    // Tuiles de cette machine qui ont eu une valeur, ou un choix : id → true. Metrx ne les masque
    // plus de lui-même
    chartsSettled: {},
    // Tuiles de cette machine que les autres Metrx ne reçoivent pas : id → true. Une tuile masquée
    // n'est pas partagée non plus
    chartsUnshared: {},
    // Page Données : vue choisie (summary, table, detailed)
    statsView: "summary",
    // Clés de la lib, par page. Le nom a changé avec le défaut : l'ancien `statsShowKeys` est
    // enregistré à true chez tout le monde, même chez ceux qui n'y ont jamais touché
    showStatsKeys: false,
    showProbesKeys: false,
  };
}

/** Canal de mise à jour déduit de la version : 2.0.0 → latest, 2.0.0-beta.1 → beta */
function getDefaultUpdateChannel() {
  const subVersion = getAppInfo().version.split("-")[1] ?? "";
  const channel = /^(alpha|beta)/.exec(subVersion)?.[1];

  return channel ?? "latest";
}

export const useUserStore = defineStore(
  "user",
  () => {
    const desktop = reactive(getDesktopSettings());
    const settings = reactive(getDefaultUserSettings());

    const isEnvDev = computed(() => {
      return import.meta.env.DEV;
    });

    // Répercute les changements de l'interface vers les réglages système (Rust)
    for (const key in desktop) {
      watch(
        () => desktop[key],
        value => {
          if (getDesktopSettings()[key] !== value) {
            setDesktopSetting(key, value);
          }
        }
      );
    }

    // Et inversement, quand un réglage est modifié depuis le tray
    if (!desktopListenerRegistered) {
      onDesktopSettingChanged((key, value) => {
        desktop[key] = value;
      });
      desktopListenerRegistered = true;
    }

    const currentTheme = computed(() =>
      settings.theme === "system" ? settings.osTheme : settings.theme
    );

    /**
     * Intervalle effectif des courbes : jamais plus court que celui des sondes, sinon les
     * nouveaux points répéteraient la même valeur.
     */
    const chartInterval = computed(() =>
      Math.max(settings.chartFrequency ?? settings.nodeFrequency, settings.nodeFrequency)
    );

    function resetAllSettings() {
      const { chartsUnshared } = settings;

      // Le partage, tenu par Rust, reste activé : ce choix aussi, sinon ces sondes partiraient
      Object.assign(settings, getDefaultUserSettings(), { chartsUnshared });
    }

    return {
      desktop,
      settings,
      isEnvDev,
      currentTheme,
      chartInterval,
      resetAllSettings,
      getDefaultUpdateChannel,
    };
  },
  {
    persist: {
      pick: ["settings"],
      beforeHydrate: context => {
        const { store } = context;
        const defaultSettings = getDefaultUserSettings();
        let hasChanges = false;

        try {
          // Get data from storage
          const storedDataStr = localStorage.getItem(store.$id);

          if (storedDataStr) {
            const storedData = JSON.parse(storedDataStr);

            if (storedData.settings) {
              // Loop through all keys in settings
              Object.keys(storedData.settings).forEach(key => {
                // If key doesn't exist in default settings, it's obsolete
                if (!(key in defaultSettings)) {
                  if (!hasChanges) {
                    console.group("Store " + store.$id);
                  }
                  console.log("🗑️ Cleaning old key: " + key);
                  delete storedData.settings[key];
                  hasChanges = true;
                }
              });

              // Save modifications if keys have been deleted
              if (hasChanges) {
                localStorage.setItem(store.$id, JSON.stringify(storedData));
                console.log("✅ Cleaning of obsolete keys completed");
              }
            }
          }
        } catch (error) {
          console.error("Error while cleaning persisted data:", error);
        } finally {
          if (hasChanges) {
            console.groupEnd();
          }
        }
      },
    },
  }
);
