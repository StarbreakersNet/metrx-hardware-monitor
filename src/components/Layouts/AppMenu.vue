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
$pin: linear-gradient(var(--mx-brand) 0 0)

// La page ouverte porte trois broches, comme la puce
:deep(.n-menu-item-content--selected::after)
  content: ""
  position: absolute

.menu-vertical :deep(.n-menu-item-content--selected::after)
  left: 4px
  top: calc(50% - 13px)
  width: 4px
  height: 26px
  background: $pin 0 0 / 100% 6px no-repeat, $pin 0 50% / 100% 6px no-repeat, $pin 0 100% / 100% 6px no-repeat

.menu-horizontal
  height: 100%

  :deep(.n-menu-item)
    height: 100%

  :deep(.n-menu-item-content)
    padding: 0 12px

  :deep(.n-menu-item-content__icon)
    margin-right: 7px !important

  :deep(.n-menu-item-content--selected::after)
    left: calc(50% - 13px)
    bottom: -2px
    width: 26px
    height: 4px
    background: $pin 0 0 / 6px 100% no-repeat, $pin 50% 0 / 6px 100% no-repeat, $pin 100% 0 / 6px 100% no-repeat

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
