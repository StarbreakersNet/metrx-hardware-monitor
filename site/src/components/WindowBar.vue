<script setup lang="ts">
import {
  IconDeviceHeartMonitorFilled,
  IconHomeFilled,
  IconInfoCircleFilled,
  IconSettingsFilled,
  IconTableFilled,
} from "@tabler/icons-vue";
import BrandLogo from "@/components/BrandLogo.vue";

const OTHER_PAGES = [
  IconTableFilled,
  IconDeviceHeartMonitorFilled,
  IconSettingsFilled,
  IconInfoCircleFilled,
];
</script>

<template>
  <div class="window-bar">
    <i v-for="square in 3" :key="square" class="window-bar-square" />
    <brand-logo class="window-bar-logo" />
    <span class="window-bar-menu" aria-hidden="true">
      <span class="window-bar-page window-bar-page--open"><icon-home-filled /></span>
      <span v-for="(icon, index) in OTHER_PAGES" :key="index" class="window-bar-page">
        <component :is="icon" />
      </span>
    </span>
  </div>
</template>

<style lang="scss" scoped>
@use "@/assets/variables";

.window-bar {
  container-type: inline-size;
  display: flex;
  gap: 7px;
  align-items: center;
  height: var(--window-bar-height, 46px);
  padding: 0 18px;
  border-bottom: 1px solid var(--window-line, #{variables.$line});
}

.window-bar-square {
  width: 11px;
  height: 11px;
  border-radius: 4px;
  background: var(--window-square, #{variables.$square});
}

.window-bar-logo {
  height: var(--window-logo-height, 21px);
  margin-left: 10px;
}

.window-bar-menu {
  display: flex;
  gap: 20px;
  align-self: stretch;
  margin-left: 20px;

  @container (max-width: 380px) {
    display: none;
  }
}

.window-bar-page {
  position: relative;
  display: grid;
  place-items: center;

  svg {
    width: 17px;
    height: 17px;
  }
}

.window-bar-page--open {
  color: var(--brand-logo-chip, #{variables.$brand});

  &::after {
    content: "";
    position: absolute;
    bottom: 0;
    width: 20px;
    height: 3px;
    background: repeating-linear-gradient(90deg, currentcolor 0 5px, transparent 5px 7.5px);
  }
}
</style>
