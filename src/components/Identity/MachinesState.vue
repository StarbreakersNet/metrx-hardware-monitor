<script setup>
import SFlex from "@/components/c/sFlex.vue";
import STag from "@/components/c/sTag.vue";
import SText from "@/components/c/sText.vue";
import ChipMark from "@/components/Identity/ChipMark.vue";
import MachineBadge from "@/components/Remote/MachineBadge.vue";
import { useI18n } from "vue-i18n";

/** Bulle de la puce : comment va chaque machine (voir `useMachineState`) */
const props = defineProps({
  machines: {
    type: Array,
    required: true,
  },
});

const GAZE = { x: 0.8, y: -0.8 };
const TYPES = { normal: "default", warning: "warning", error: "error" };

const { t } = useI18n();
</script>

<template>
  <s-flex :size="14" class="tw:py-1" role="list" vertical>
    <s-flex
      v-for="machine in props.machines"
      :key="machine.id"
      :size="12"
      :wrap="false"
      class="machine"
      role="listitem">
      <chip-mark
        :class="{ asleep: !machine.online }"
        :closed="!machine.online"
        :gaze="GAZE"
        :level="machine.level"
        :size="22" />
      <s-flex :size="0" class="machine-text" vertical>
        <s-flex :size="6" :wrap="false" align="center">
          <s-text strong>{{ machine.name }}</s-text>
          <machine-badge
            v-if="machine.isRemote"
            :machine-id="machine.id"
            :online="machine.online" />
        </s-flex>
        <s-text :depth="machine.online ? 1 : 3" :type="TYPES[machine.level]">
          {{ machine.sentence }}
        </s-text>
        <s-flex v-if="machine.others.length" :size="4" align="center" class="others">
          <s-text class="small" depth="3">{{ t("state.also") }}</s-text>
          <s-tag v-for="other in machine.others" :key="other.id" size="small">
            {{ other.label }}
          </s-tag>
        </s-flex>
        <s-text class="small hardware" depth="3" tag="div">
          <s-flex :size="0">
            <span v-for="component in machine.hardware" :key="component">{{ component }}</span>
          </s-flex>
        </s-text>
      </s-flex>
    </s-flex>
  </s-flex>
</template>

<style lang="sass" scoped>
.machine :deep(.chip-mark)
  margin-top: 1px

.asleep
  opacity: .45

.machine-text
  min-width: 0

.others
  margin: 4px 0 2px

.small
  font-size: .85em

// Un composant ne se coupe pas : la ligne passe entre deux
.hardware span
  white-space: nowrap

  &:not(:last-child)::after
    content: "·"
    margin: 0 .35em
</style>
