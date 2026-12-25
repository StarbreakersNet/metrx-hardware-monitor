<script setup>
import AppMasonry from "@/components/AppMasonry.vue";
import StatsCardHeader from "@/components/Stats/StatsCardHeader.vue";
import StatsRow from "@/components/Stats/StatsRow.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { useI18n } from "vue-i18n";

/** Synthèse : l'essentiel de chaque composant dans une carte compacte */
const props = defineProps({
  groups: { type: Array, required: true },
  showKeys: { type: Boolean, default: true },
  // Nombre de valeurs de la vue détaillée, par composant
  detailCounts: { type: Object, default: () => ({}) },
});

const emit = defineEmits(["details"]);

const { t } = useI18n();
</script>

<template>
  <app-masonry :gap="12" :items="props.groups" :min-column-width="380">
    <template #default="{ item: group }">
      <n-card class="summary-card" size="small">
        <template #header>
          <stats-card-header :icon="group.icon" :title="group.title">
            <span v-if="props.showKeys" class="mx-code">{{ group.sources }}</span>
          </stats-card-header>
        </template>
        <template #header-extra>
          <n-button
            icon-placement="right"
            quaternary
            size="small"
            type="primary"
            @click="emit('details', group.component)">
            {{ t("stats.details", { count: props.detailCounts[group.component] ?? 0 }) }}
            <template #icon><app-icon name="chevron-right" size="16" stroke="2" /></template>
          </n-button>
        </template>
        <stats-row
          v-for="row in group.rows"
          :key="row.id"
          :row="row"
          :show-keys="props.showKeys"
          show-bar />
      </n-card>
    </template>
  </app-masonry>
</template>

<style lang="sass" scoped>
.summary-card
  :deep(.n-card-header)
    align-items: flex-start
    column-gap: 12px

  :deep(.n-card-header__main)
    min-width: 0

  :deep(.n-card-header__extra)
    flex-shrink: 0
</style>
