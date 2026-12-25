<script setup lang="ts">
import BrandLogo from "@/components/BrandLogo.vue";
</script>

<template>
  <div class="window-bar">
    <i v-for="square in 3" :key="square" class="window-bar-square" />
    <brand-logo class="window-bar-logo" />
  </div>
</template>

<style lang="scss" scoped>
@use "@/assets/variables";

.window-bar {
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
</style>
