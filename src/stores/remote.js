import remoteApi from "@/api/remote";
import { SOURCE_PARAMS } from "@/models/metricSources";
import { getMachineId, getRemoteEntries, isShownByDefault } from "@/models/remoteEntries";
import { useUserStore } from "@/stores/user";
import { defineStore } from "pinia";
import { computed, reactive, ref, shallowReactive, watch } from "vue";

export const useRemoteStore = defineStore(
  "remote",
  () => {
    const user = useUserStore();
    const state = ref({
      sharing: { enabled: false, name: "", port: null, addresses: [], error: null },
      pairing: null,
      clients: [],
      machines: [],
      discovered: [],
    });
    const metrics = shallowReactive({});
    const peakClocks = {};

    /**
     * Dernières mesures connues de chaque machine, enregistrées quand sa liste de tuiles change :
     * au lancement, les tuiles d'une machine éteinte restent à leur place.
     */
    const snapshots = ref({});

    /** Machine ouverte par chaque page qui montre toutes ses sources : { id, detailed } */
    const openedMachines = reactive({});

    const machines = computed(() => state.value.machines);

    const entriesByMachine = computed(() =>
      Object.fromEntries(
        machines.value.map(machine => [
          machine.id,
          getRemoteEntries(
            machine,
            metrics[machine.id] ?? snapshots.value[machine.id] ?? {},
            peakClocks[machine.id]
          ),
        ])
      )
    );
    const entries = computed(() => Object.values(entriesByMachine.value).flat());

    /** Comme pour cette machine, seules les sources d'une tuile affichée sont demandées */
    function getWatchedSources(id, { isOpened, detailed }) {
      return Object.keys(SOURCE_PARAMS).filter(source => {
        if (source === "time") {
          return detailed;
        }

        const tiles = entriesByMachine.value[id].filter(entry => entry.source === source);

        return (
          isOpened || !tiles.length || tiles.some(entry => !user.settings.chartsHidden[entry.id])
        );
      });
    }

    const watches = computed(() =>
      machines.value.map(({ id }) => {
        const opened = Object.values(openedMachines).filter(machine => machine.id === id);
        const detailed = opened.some(machine => machine.detailed);

        return {
          id,
          sources: getWatchedSources(id, { isOpened: opened.length > 0, detailed }),
          interval: user.settings.nodeFrequency,
          detailed,
        };
      })
    );
    const watchKey = computed(() => JSON.stringify(watches.value));

    async function init() {
      remoteApi.onData(storeMetrics);
      await remoteApi.onState(value => (state.value = value));
      state.value = await remoteApi.getState();

      watch(
        watchKey,
        () => watches.value.forEach(({ id, ...options }) => remoteApi.watch(id, options)),
        { immediate: true }
      );
    }

    function storeMetrics({ id, metrics: received }) {
      const machine = machines.value.find(item => item.id === id);

      if (!machine) {
        return;
      }

      const isNew = !snapshots.value[id];

      peakClocks[id] = Math.max(peakClocks[id] ?? 0, received.cpuCurrentSpeed?.avg ?? 0);
      // Les sources qui ne sont plus demandées gardent leur dernière valeur : leurs tuiles restent
      // connues de la page Sondes
      metrics[id] = { ...(metrics[id] ?? snapshots.value[id]), ...received };

      const list = getRemoteEntries(machine, metrics[id], peakClocks[id]);

      if (isNew) {
        list
          .filter(entry => !isShownByDefault(entry))
          .forEach(entry => (user.settings.chartsHidden[entry.id] = true));
      }
      if (isNew || !hasSameTiles(id, list)) {
        snapshots.value[id] = metrics[id];
      }
    }

    function hasSameTiles(id, list) {
      const known = getRemoteEntries({ id, status: "offline" }, snapshots.value[id]);

      return known.map(entry => entry.id).join() === list.map(entry => entry.id).join();
    }

    /** `id` à null quand la page se ferme ou montre cette machine */
    function openMachine(page, id, { detailed = false } = {}) {
      if (id) {
        openedMachines[page] = { id, detailed };
      } else {
        delete openedMachines[page];
      }
    }

    async function forget(id) {
      await remoteApi.forget(id);
      delete metrics[id];
      delete snapshots.value[id];
      delete peakClocks[id];
      forgetTiles(id);
    }

    function forgetTiles(machineId) {
      const { settings } = user;
      const isForgotten = key => getMachineId(key) === machineId;

      [settings.chartsHidden, settings.chartsOrder, settings.chartsMerged, settings.chartsColors]
        .flatMap(map => Object.keys(map).map(key => [map, key]))
        .filter(([, key]) => isForgotten(key))
        .forEach(([map, key]) => delete map[key]);

      Object.keys(settings.chartsMerged).forEach(key => {
        settings.chartsMerged[key] = settings.chartsMerged[key].filter(id => !isForgotten(id));
      });
      settings.chartsSettings = settings.chartsSettings.filter(({ id }) => !isForgotten(id));
    }

    return {
      state,
      snapshots,
      machines,
      entries,
      entriesByMachine,
      metrics,
      init,
      openMachine,
      forget,
    };
  },
  { persist: { pick: ["snapshots"] } }
);
