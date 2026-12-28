import remoteApi from "@/api/remote";
import { SOURCE_PARAMS } from "@/models/metricSources";
import {
  getMachineId,
  getRemoteEntries,
  isShownByDefault,
  keepKnownGpus,
} from "@/models/remoteEntries";
import { useUserStore } from "@/stores/user";
import { useMachineColorsStore } from "@/stores/machineColors";
import { defineStore } from "pinia";
import { computed, reactive, ref, shallowReactive, watch } from "vue";

export const useRemoteStore = defineStore(
  "remote",
  () => {
    const user = useUserStore();
    const colors = useMachineColorsStore();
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

    /** Ids des tuiles déjà reçues de chaque machine : les nouvelles suivent `isShownByDefault` */
    const knownTiles = ref({});

    /** Par machine, borne haute des tuiles qui ont déjà eu une valeur (voir `getRemoteEntries`) */
    const seenMaxima = ref({});

    /** Machine ouverte par chaque page qui montre toutes ses sources : { id, detailed } */
    const openedMachines = reactive({});

    const machines = computed(() => state.value.machines);

    // Avant le rendu : une machine n'est jamais dessinée sans sa couleur
    watch(machines, list => colors.assign(list.map(({ id }) => id)), { flush: "sync" });

    const entriesByMachine = computed(() =>
      Object.fromEntries(
        machines.value.map(machine => [
          machine.id,
          getRemoteEntries(machine, metrics[machine.id] ?? snapshots.value[machine.id] ?? {}, {
            cpuPeakClock: peakClocks[machine.id],
            seenMaxima: seenMaxima.value[machine.id],
          }),
        ])
      )
    );
    const entries = computed(() => Object.values(entriesByMachine.value).flat());

    /**
     * Comme pour cette machine, seules les sources d'une tuile affichée sont demandées. Les autres
     * sont connues quand même : une machine envoie tout ce qu'elle partage à la connexion.
     */
    function getWatchedSources(id, { isOpened, detailed }) {
      return Object.keys(SOURCE_PARAMS).filter(source => {
        if (source === "time") {
          return detailed;
        }
        return entriesByMachine.value[id]
          .filter(entry => entry.source === source)
          .some(entry => isOpened || !user.settings.chartsHidden[entry.id]);
      });
    }

    const unshared = computed(() => {
      const { chartsHidden, chartsUnshared } = user.settings;

      return Object.keys({ ...chartsHidden, ...chartsUnshared }).filter(id => !getMachineId(id));
    });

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
      watch(unshared, ids => remoteApi.setUnshared(ids), { immediate: true });
    }

    function storeMetrics({ id, metrics: payload }) {
      const machine = machines.value.find(item => item.id === id);

      if (!machine) {
        return;
      }

      const known = metrics[id] ?? snapshots.value[id];
      const received = keepKnownGpus(payload, known);

      peakClocks[id] = Math.max(peakClocks[id] ?? 0, received.cpuCurrentSpeed?.avg ?? 0);
      // Les sources qui ne sont plus demandées gardent leur dernière valeur : leurs tuiles restent
      // connues de la page Sondes
      metrics[id] = received.complete ? received : { ...known, ...received };

      const list = getRemoteEntries(machine, metrics[id], { cpuPeakClock: peakClocks[id] });

      rememberSeenTiles(id, list);
      if (!snapshots.value[id] || !hasSameTiles(id, list)) {
        hideNewTiles(id, list);
        snapshots.value[id] = metrics[id];
      }
    }

    function rememberSeenTiles(id, list) {
      const maxima = (seenMaxima.value[id] ??= {});

      list
        .filter(entry => entry.available && maxima[entry.id] !== (entry.max ?? null))
        .forEach(entry => (maxima[entry.id] = entry.max ?? null));
    }

    function hideNewTiles(id, list) {
      const known = knownTiles.value[id] ?? [];
      const added = list.filter(entry => !known.includes(entry.id));

      added
        .filter(entry => !isShownByDefault(entry))
        .forEach(entry => (user.settings.chartsHidden[entry.id] = true));
      knownTiles.value[id] = [...known, ...added.map(entry => entry.id)];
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

    /** Elle est connectée, mais son utilisateur a choisi de ne rien montrer */
    function sharesNothing({ id, status }) {
      return status === "online" && Boolean(metrics[id]) && !entriesByMachine.value[id].length;
    }

    async function forget(id) {
      await remoteApi.forget(id);
      delete metrics[id];
      delete snapshots.value[id];
      delete knownTiles.value[id];
      delete seenMaxima.value[id];
      delete peakClocks[id];
      forgetTiles(id);
      colors.release(id);
    }

    function forgetTiles(machineId) {
      const { settings } = user;
      const isForgotten = key => getMachineId(key) === machineId;

      [
        settings.chartsHidden,
        settings.chartsOrder,
        settings.chartsSizes,
        settings.chartsMerged,
        settings.chartsColors,
      ]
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
      knownTiles,
      seenMaxima,
      machines,
      entries,
      entriesByMachine,
      metrics,
      init,
      openMachine,
      sharesNothing,
      forget,
    };
  },
  { persist: { pick: ["snapshots", "knownTiles", "seenMaxima"] } }
);
