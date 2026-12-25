<script setup>
import { useSystemStore } from "@/stores/system";
import { computed } from "vue";

const system = useSystemStore();

const versions = computed(() => {
  return [
    { label: "Tauri", value: system.info.versions?.tauri ?? "⚠" },
    { label: "WebView", value: system.info.versions?.webview ?? "⚠" },
    { label: "Bun", value: system.info.versions?.bun ?? "⚠" },
    { label: "SystemInformation", value: system.info.version ?? "⚠" },
  ];
});
</script>

<template>
  <dl class="versions">
    <div v-for="item in versions" :key="item.label">
      <dt>{{ item.label }}</dt>
      <dd>{{ item.value }}</dd>
    </div>
  </dl>
</template>

<style lang="sass" scoped>
.versions
  display: grid
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr))
  gap: 4px 28px
  margin: 0

  div
    display: flex
    justify-content: space-between
    gap: 12px

  dt
    color: var(--mx-muted)

  dd
    margin: 0
    font-variant-numeric: tabular-nums
</style>
