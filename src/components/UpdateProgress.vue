<script setup>
import SFlex from "@/components/c/sFlex.vue";
import SProgress from "@/components/c/sProgress.vue";
import SText from "@/components/c/sText.vue";
import { useI18n } from "vue-i18n";

const props = defineProps({
  progress: {
    type: Object,
    required: true,
  },
});

const { t } = useI18n();
</script>

<template>
  <s-flex :size="6" class="update-progress" vertical>
    <s-flex :wrap="false" justify="space-between">
      <span>{{ t("updater.downloading") }}</span>
      <s-text strong>{{ t("updater.percent", { percent: props.progress.percent }) }}</s-text>
    </s-flex>
    <s-progress :percentage="props.progress.percent" />
    <s-flex :wrap="false" class="details" justify="space-between">
      <s-text depth="3">{{ props.progress.transferred }} / {{ props.progress.total }}</s-text>
      <s-text depth="3">{{ props.progress.bytesPerSecond }}</s-text>
    </s-flex>
  </s-flex>
</template>

<style lang="sass" scoped>
.update-progress
  width: 280px
  max-width: 100%
  font-variant-numeric: tabular-nums

.details
  font-size: .85em
</style>
