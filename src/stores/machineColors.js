import { defineStore } from "pinia";
import { ref } from "vue";

/** `--mx-machine-1` à `--mx-machine-4`, dans `identity.css` */
const COLORS_COUNT = 4;

/**
 * Couleur de chaque autre Metrx. Elle est attribuée une fois et enregistrée : elle ne change pas
 * quand une autre machine est ajoutée, oubliée ou éteinte.
 */
export const useMachineColorsStore = defineStore(
  "machineColors",
  () => {
    /** Id de la machine → numéro de sa couleur */
    const numbers = ref({});

    function getLeastUsedNumber() {
      const uses = Array(COLORS_COUNT).fill(0);

      Object.values(numbers.value).forEach(number => (uses[number - 1] += 1));
      return uses.indexOf(Math.min(...uses)) + 1;
    }

    function assign(ids) {
      ids
        .filter(id => !numbers.value[id])
        .forEach(id => (numbers.value[id] = getLeastUsedNumber()));
    }

    function release(id) {
      delete numbers.value[id];
    }

    function getColor(id) {
      const color = `--mx-machine-${numbers.value[id]}`;

      return { main: `var(${color})`, soft: `var(${color}-soft)` };
    }

    return { numbers, assign, release, getColor };
  },
  { persist: { pick: ["numbers"] } }
);
