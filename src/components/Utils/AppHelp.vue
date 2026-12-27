<script setup>
import SButton from "@/components/c/sButton.vue";
import SPopover from "@/components/c/sPopover.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { useI18n } from "vue-i18n";

/** Explication d'une page, au survol ou au focus d'un bouton */
const { t } = useI18n();
</script>

<template>
  <s-popover placement="bottom-end" style="max-width: 26em">
    <template #trigger>
      <s-button :aria-label="t('common.help')" quaternary>
        <template #icon>
          <app-icon name="info-square-rounded" />
        </template>
      </s-button>
    </template>
    <slot />
  </s-popover>
</template>
