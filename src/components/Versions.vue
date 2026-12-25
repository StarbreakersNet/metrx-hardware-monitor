<script setup>
import SFlex from "@/components/c/sFlex.vue";
import STag from "@/components/c/sTag.vue";
import { useSystemStore } from "@/stores/system";
import { computed } from "vue";

const system = useSystemStore();

const tags = computed(() => {
  return [
    { type: "info", label: "Tauri", value: system.info.versions?.tauri ?? "⚠" },
    { type: "info", label: "WebView", value: system.info.versions?.webview ?? "⚠" },
    { type: "info", label: "Bun", value: system.info.versions?.bun ?? "⚠" },
    { type: "info", label: "SystemInformation", value: system.info.version ?? "⚠" },
  ];
});
</script>

<template>
  <s-flex>
    <s-tag v-for="tag in tags" :key="tag.label + '#' + tag.value" bordered type="info">
      {{ tag.label }} v{{ tag.value }}
    </s-tag>
  </s-flex>
</template>
