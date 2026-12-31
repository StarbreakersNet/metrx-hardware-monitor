<script setup>
import SFlex from "@/components/c/sFlex.vue";
import SInputNumber from "@/components/c/sInputNumber.vue";
import SRadioButton from "@/components/c/sRadioButton.vue";
import SRadioGroup from "@/components/c/sRadioGroup.vue";
import SSelect from "@/components/c/sSelect.vue";
import SSwitch from "@/components/c/sSwitch.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { computed } from "vue";

const props = defineProps({
  type: {
    type: String,
    validator() {
      return true;
    },
  },
  options: {
    type: Array,
  },
  store: {
    type: Object,
    required: true,
  },
  path: {
    type: Array,
    required: true,
  },
  min: {
    type: Number,
    default: 1,
  },
  max: {
    type: Number,
    default: null,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
});

function getValueByPath(store, path) {
  // Utilisation de reduce pour naviguer à travers le store en suivant le path
  // On retourne la valeur à la fin du chemin
  return path.reduce((currentObject, key) => {
    // À chaque itération, on prend l'objet actuel et la clé suivante dans le chemin
    // puis on retourne l'objet suivant dans le chemin
    return currentObject[key];
  }, store);
}

function setValueByPath(store, path, value) {
  // Copie du chemin sans la dernière clé
  let pathWithoutLastKey = path.slice(0, -1);

  // Utilisation de reduce pour naviguer jusqu'à l'objet parent de la dernière clé
  let parentObject = pathWithoutLastKey.reduce((currentObject, key) => {
    return currentObject[key];
  }, store);

  // Récupération de la dernière clé
  let lastKey = path[path.length - 1];

  // Assignation de la nouvelle valeur à la dernière clé de l'objet parent
  parentObject[lastKey] = value;
}

function updateValue(newValue) {
  value.value = newValue;
}

const value = computed({
  get() {
    return getValueByPath(props.store, props.path);
  },
  set(newValue) {
    setValueByPath(props.store, props.path, newValue);
  },
});
</script>

<template>
  <s-radio-group v-if="type === 'choice'" :value="value" @update:value="updateValue($event)">
    <s-radio-button v-for="option in options" :key="option.value" :value="option.value">
      <s-flex :size="6" :wrap="false" align="center">
        <app-icon v-if="option.icon" :name="option.icon" size="1.1em" />
        {{ option.label }}
      </s-flex>
    </s-radio-button>
  </s-radio-group>
  <s-select
    v-else-if="type === 'select'"
    class="field"
    :options="options"
    :value="value"
    filterable
    @update:value="updateValue($event)" />
  <s-input-number
    v-else-if="type === 'number'"
    :value="value"
    :min="min"
    :max="max"
    :disabled="disabled"
    class="field"
    @update:value="updateValue($event)" />
  <s-switch v-else-if="type === 'switch'" :value="value" @update:value="updateValue($event)" />
</template>

<style lang="sass" scoped>
.field
  width: 160px
</style>
