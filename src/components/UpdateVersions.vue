<script setup>
import SFlex from "@/components/c/sFlex.vue";
import STag from "@/components/c/sTag.vue";
import SText from "@/components/c/sText.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { getReleaseChannel } from "@/models/releaseChannels";
import { computed } from "vue";
import { useI18n } from "vue-i18n";

/** Bulle du bouton de mise à jour : version installée, version en attente, et leur canal */
const props = defineProps({
  current: {
    type: String,
    required: true,
  },
  pending: {
    type: String,
    default: null,
  },
});

const { t } = useI18n();

const rows = computed(() => {
  const versions = [{ key: "currentVersion", version: props.current, type: "default" }];

  if (props.pending) {
    versions.push({ key: "pendingVersion", version: props.pending, type: "primary" });
  }
  return versions.map(row => ({ ...row, channel: getReleaseChannel(row.version) }));
});
</script>

<template>
  <s-flex :size="10" class="update-versions" vertical>
    <dl class="versions">
      <div v-for="row in rows" :key="row.key" class="version-row">
        <dt>
          <s-text depth="3">{{ t(`updater.${row.key}`) }}</s-text>
        </dt>
        <dd class="number">{{ row.version }}</dd>
        <dd>
          <s-tag :type="row.type" size="small">
            <template #icon>
              <app-icon :name="row.channel.icon" size="1em" />
            </template>
            {{ row.channel.label }}
          </s-tag>
        </dd>
      </div>
    </dl>
    <s-text class="hint" depth="3">
      {{ props.pending ? t("updater.installHint") : t("updater.checkHint") }}
    </s-text>
  </s-flex>
</template>

<style lang="sass" scoped>
.update-versions
  padding: 4px 0

.versions
  display: grid
  grid-template-columns: repeat(3, auto)
  align-items: center
  gap: 6px 12px
  margin: 0

.version-row
  display: contents

dd
  margin: 0

.number
  font-weight: 600
  font-variant-numeric: tabular-nums

.hint
  font-size: .85em
</style>
