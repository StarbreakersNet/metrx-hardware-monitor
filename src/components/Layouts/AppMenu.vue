<script setup>
import { renderAppIcon } from "@/appUtils";
import appMenuOptions from "@/models/appMenuOptions";
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";

/** Menu principal, dans la barre du haut ou sur le côté. */
const props = defineProps({
  mode: {
    type: String,
    default: "horizontal",
  },
  collapsed: {
    type: Boolean,
    default: false,
  },
  collapsedWidth: {
    type: Number,
    default: 64,
  },
});

const router = useRouter();
const { t } = useI18n();
const menuOptions = computed(() => appMenuOptions(t));
</script>

<template>
  <n-menu
    :class="`menu-${props.mode}`"
    :collapsed="props.collapsed"
    :collapsed-icon-size="22"
    :collapsed-width="props.collapsedWidth"
    :icon-size="props.mode === 'vertical' ? 22 : 18"
    :mode="props.mode"
    :options="menuOptions"
    :render-icon="renderAppIcon"
    :value="router.currentRoute.value.name ?? null"
    @update:value="router.push({ name: $event })" />
</template>

<style lang="sass" scoped>
.menu-horizontal
  height: 100%

  :deep(.n-menu-item)
    height: 100%

  :deep(.n-menu-item-content)
    padding: 0 12px

  :deep(.n-menu-item-content__icon)
    margin-right: 7px !important

@container window (max-width: 1060px)
  .menu-horizontal
    :deep(.n-menu-item-content)
      padding: 0 7px

    :deep(.n-menu-item-content__icon)
      margin-right: 5px !important

@container window (max-width: 930px)
  .menu-horizontal
    :deep(.n-menu-item-content-header)
      display: none

    :deep(.n-menu-item-content__icon)
      margin-right: 0 !important
</style>
