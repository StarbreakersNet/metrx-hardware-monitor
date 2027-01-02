<script setup lang="ts">
import { chipPath, PINS } from "@/utils/chip";

const NAME_PATH =
  "M72.04 0V-527.96H674.1Q835.92 -527.96 835.92 -365.9V0H697.92V-375.9Q697.92 -407.92 665.9 -407.92H523.36V0H384.6V-407.92H210.04V0ZM938.04 -162.06V-365.9Q938.04 -527.96 1100.1 -527.96H1230.1Q1391.92 -527.96 1391.92 -365.9V-213.08H1076.04V-152.06Q1076.04 -120.04 1108.06 -120.04H1371.92V-44.63L1311.9 0H1100.1Q938.04 0 938.04 -162.06ZM1076.04 -318.64H1253.92V-375.9Q1253.92 -407.92 1221.9 -407.92H1108.06Q1076.04 -407.92 1076.04 -375.9ZM1494.04 -162.06V-690H1632.04V-527.96H1804.07V-407.92H1632.04V-152.06Q1632.04 -120.04 1664.06 -120.04H1814.07V-44.63L1754.06 0H1656.1Q1494.04 0 1494.04 -162.06ZM1888.04 0V-460Q1925.09 -527.96 2030.1 -527.96H2138.06L2198.07 -483.33V-407.92H2067.02Q2036.84 -407.92 2026.04 -393.12V0ZM2221.95 -22.96 2394.66 -267.05 2226.9 -505 2238 -527.96H2365.37L2471.97 -370.46L2578.56 -527.96H2705.93L2717.03 -505L2549.51 -267.05L2721.98 -22.96L2711.12 0H2583.51L2471.97 -162.87L2360.42 0H2233.05Z";
const PUPIL = { x: 32, y: 22, width: 10, height: 10, rx: 3.2 };

const { isOnDark = false } = defineProps<{ isOnDark?: boolean }>();
</script>

<template>
  <svg
    class="brand-logo"
    :class="{ 'brand-logo--on-dark': isOnDark }"
    viewBox="0 0 225.4 64"
    role="img"
    aria-label="Metrx">
    <g class="brand-logo-chip">
      <rect v-for="(pin, index) in PINS" :key="index" v-bind="pin" rx="2.2" />
      <path fill-rule="evenodd" :d="chipPath(0)" />
    </g>
    <rect class="brand-logo-pupil" v-bind="PUPIL" />
    <path transform="translate(72.97 46.78) scale(0.056)" :d="NAME_PATH" />
  </svg>
</template>

<style lang="scss" scoped>
@use "@/assets/variables";

.brand-logo {
  display: block;
  width: auto;
  fill: currentcolor;
}

.brand-logo-chip,
.brand-logo-pupil {
  fill: var(--brand-logo-chip, #{variables.$brand});
}

.brand-logo--on-dark {
  .brand-logo-chip {
    fill: variables.$bright;
  }

  .brand-logo-pupil {
    fill: #fff;
  }
}
</style>
