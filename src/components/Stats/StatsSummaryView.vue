<script setup>
import AppMasonry from "@/components/AppMasonry.vue";
import SAvatar from "@/components/c/sAvatar.vue";
import SButton from "@/components/c/sButton.vue";
import SCard from "@/components/c/sCard.vue";
import SFlex from "@/components/c/sFlex.vue";
import SText from "@/components/c/sText.vue";
import StatsRow from "@/components/Stats/StatsRow.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { useI18n } from "vue-i18n";

/** Synthèse : l'essentiel de chaque composant sur des lignes compactes */
const props = defineProps({
  groups: {
    type: Array,
    required: true,
  },
  showKeys: {
    type: Boolean,
    default: true,
  },
  // Nombre de valeurs de la vue détaillée, par composant
  detailCounts: {
    type: Object,
    default: () => ({}),
  },
});

const emit = defineEmits(["details"]);

const { t } = useI18n();
</script>

<template>
  <app-masonry :items="props.groups" :max-columns="4" :min-column-width="360">
    <template #default="{ item: group }">
      <s-card class="summary-card" size="small">
        <template #header>
          <s-flex :wrap="false" align="center" class="group-header">
            <s-avatar :size="36" class="group-icon">
              <app-icon :name="group.icon" />
            </s-avatar>
            <s-flex :size="0" align="start" class="group-titles" vertical>
              <s-text strong>{{ group.title }}</s-text>
              <s-text
                v-if="props.showKeys"
                :title="group.sources"
                class="group-sources"
                code
                depth="3">
                {{ group.sources }}
              </s-text>
            </s-flex>
          </s-flex>
        </template>
        <template #header-extra>
          <s-button secondary size="small" type="primary" @click="emit('details', group.component)">
            {{ t("stats.details", { count: props.detailCounts[group.component] ?? 0 }) }}
          </s-button>
        </template>
        <stats-row
          v-for="row in group.rows"
          :key="row.id"
          :row="row"
          :show-key="props.showKeys"
          show-bar />
      </s-card>
    </template>
  </app-masonry>
</template>

<style lang="sass" scoped>
// Le titre et les sources passent à la ligne ; le bouton « Détails » garde sa largeur
.summary-card
  :deep(.n-card-header)
    column-gap: 1em

  :deep(.n-card-header__main)
    min-width: 0

  :deep(.n-card-header__extra)
    flex-shrink: 0

.group-header,
.group-titles
  min-width: 0

.group-icon
  flex-shrink: 0

.group-sources
  max-width: 100%
  overflow: hidden
  box-sizing: border-box
  font-size: .75em
  text-overflow: ellipsis
  white-space: nowrap
</style>
