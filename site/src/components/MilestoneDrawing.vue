<script setup lang="ts">
const { step } = defineProps<{
  /** 0 la première fenêtre, 1 l'app de bureau, 2 la version 2.0, 3 la page Données, 4 la version 3.0 */
  step: number;
}>();
</script>

<template>
  <svg class="milestone-drawing" viewBox="0 0 112 80" aria-hidden="true">
    <rect class="milestone-frame" x="1.5" y="1.5" width="109" height="77" rx="13" />
    <path class="milestone-frame" d="M2 18h108" />
    <template v-if="step === 0">
      <text x="14" y="42" font-size="20">54°</text>
      <text x="14" y="66" font-size="20">61°</text>
      <rect class="milestone-soft" x="58" y="30" width="38" height="8" rx="3" />
      <rect class="milestone-soft" x="58" y="54" width="28" height="8" rx="3" />
    </template>
    <template v-else-if="step === 1">
      <path class="milestone-frame" d="M29 18v60" />
      <rect class="milestone-strong" x="10" y="27" width="10" height="8" rx="3" />
      <rect class="milestone-soft" x="10" y="41" width="10" height="8" rx="3" />
      <rect class="milestone-soft" x="10" y="55" width="10" height="8" rx="3" />
      <path class="milestone-curve" d="M38 62l14-14 12 8 14-24 22 18" />
    </template>
    <template v-else-if="step === 2">
      <rect class="milestone-bright" x="10" y="27" width="42" height="42" rx="8" />
      <rect class="milestone-soft" x="60" y="27" width="42" height="17" rx="6" />
      <rect class="milestone-soft" x="60" y="52" width="42" height="17" rx="6" />
      <path class="milestone-curve milestone-curve--dark" d="M17 57l9-12 9 8 10-14" />
    </template>
    <template v-else-if="step === 3">
      <rect class="milestone-soft" x="10" y="28" width="26" height="7" rx="3" />
      <rect class="milestone-strong" x="10" y="44" width="38" height="7" rx="3" />
      <rect class="milestone-soft" x="10" y="60" width="22" height="7" rx="3" />
      <rect class="milestone-soft" x="66" y="28" width="36" height="7" rx="3" />
      <rect class="milestone-strong" x="78" y="44" width="24" height="7" rx="3" />
      <rect class="milestone-soft" x="72" y="60" width="30" height="7" rx="3" />
    </template>
    <template v-else>
      <rect class="milestone-strong" x="10" y="27" width="56" height="18" rx="5" />
      <rect class="milestone-soft" x="72" y="27" width="30" height="18" rx="5" />
      <rect class="milestone-soft" x="10" y="51" width="30" height="18" rx="5" />
      <rect class="milestone-remote" x="46" y="51" width="56" height="18" rx="5" />
      <path class="milestone-waves" d="M69 55q-4 5 0 10M79 55q4 5 0 10M74 60h.01" />
    </template>
  </svg>
</template>

<style lang="scss" scoped>
@use "@/assets/variables";

.milestone-drawing {
  display: block;
  color: variables.$ink;
  fill: currentcolor;
}

.milestone-frame {
  fill: none;
  stroke: currentcolor;
  stroke-width: 3;

  &:first-child {
    fill: #eefaf9;
  }
}

.milestone-soft {
  fill: #8fd6d6;
}

.milestone-strong {
  fill: variables.$brand;
}

.milestone-bright {
  fill: variables.$bright;
}

.milestone-remote {
  fill: #614afc;
}

.milestone-waves {
  fill: none;
  stroke: #fff;
  stroke-width: 3;
  stroke-linecap: round;
}

.milestone-curve {
  fill: none;
  stroke: variables.$brand;
  stroke-width: 4;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.milestone-curve--dark {
  stroke: variables.$deep;
}
</style>
