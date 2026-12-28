<script setup>
import { currentPlatform } from "@/api/app";
import remoteApi from "@/api/remote";
import SAlert from "@/components/c/sAlert.vue";
import SButton from "@/components/c/sButton.vue";
import SFlex from "@/components/c/sFlex.vue";
import SInput from "@/components/c/sInput.vue";
import SList from "@/components/c/sList.vue";
import SListItem from "@/components/c/sListItem.vue";
import SPopconfirm from "@/components/c/sPopconfirm.vue";
import SSwitch from "@/components/c/sSwitch.vue";
import STag from "@/components/c/sTag.vue";
import SText from "@/components/c/sText.vue";
import SThing from "@/components/c/sThing.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { getPlatformIcon, getPlatformName } from "@/models/platforms";
import { useRemoteStore } from "@/stores/remote";
import { useMessage } from "naive-ui";
import { computed, onUnmounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

const remote = useRemoteStore();
const message = useMessage();
const { t } = useI18n();

const sharing = computed(() => remote.state.sharing);
const pairing = computed(() => remote.state.pairing);
const address = computed(() =>
  sharing.value.addresses.map(ip => `${ip}:${sharing.value.port}`).join(", ")
);

const name = ref("");
watch(
  () => sharing.value.name,
  value => (name.value = value),
  { immediate: true }
);

async function run(action) {
  try {
    await action();
  } catch (reason) {
    message.error(t(`remote.errors.${reason}`));
  }
}

function setEnabled(enabled) {
  return run(() => remoteApi.setSharing(enabled, sharing.value.name));
}

function saveName() {
  const value = name.value.trim();

  if (!value) {
    name.value = sharing.value.name;
  } else if (value !== sharing.value.name) {
    run(() => remoteApi.setSharing(sharing.value.enabled, value));
  }
}

const now = ref(Date.now());
const remaining = computed(() => {
  const seconds = Math.max(0, Math.ceil(((pairing.value?.expiresAt ?? 0) - now.value) / 1000));

  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
});
let timer = null;

watch(
  () => Boolean(pairing.value),
  active => {
    clearInterval(timer);
    now.value = Date.now();
    if (active) {
      timer = setInterval(() => (now.value = Date.now()), 1000);
    }
  },
  { immediate: true }
);
onUnmounted(() => clearInterval(timer));

const readableCode = computed(() => pairing.value?.code.replace(/(\d{3})/, "$1 "));
</script>

<template>
  <s-flex size="large" vertical>
    <s-list bordered>
      <s-list-item>
        <template #prefix>
          <app-icon name="access-point" size="1.5em" />
        </template>
        <s-thing :description="t('remote.sharing.description')" :title="t('remote.sharing.label')">
          <s-alert v-if="sharing.error" :show-icon="false" type="error">
            {{ t(`remote.errors.${sharing.error}`) }}
          </s-alert>
          <s-text v-else-if="currentPlatform === 'windows' && !sharing.enabled" depth="3">
            {{ t("remote.sharing.windowsFirewall") }}
          </s-text>
        </s-thing>
        <template #suffix>
          <s-switch
            :aria-label="t('remote.sharing.label')"
            :value="sharing.enabled"
            @update:value="setEnabled($event)" />
        </template>
      </s-list-item>
      <s-list-item>
        <template #prefix>
          <app-icon name="tag" size="1.5em" />
        </template>
        <s-thing :description="t('remote.name.description')" :title="t('remote.name.label')" />
        <template #suffix>
          <s-input
            v-model:value="name"
            :aria-label="t('remote.name.label')"
            :maxlength="32"
            class="name"
            @blur="saveName()"
            @keydown.enter="$event.target.blur()" />
        </template>
      </s-list-item>
      <s-list-item v-if="sharing.enabled">
        <template #prefix>
          <app-icon name="key" size="1.5em" />
        </template>
        <s-thing
          :description="t(`remote.pairing.${pairing ? 'active' : 'description'}`)"
          :title="t('remote.pairing.label')">
          <template v-if="address" #footer>
            <s-text depth="3">{{ t("remote.pairing.address", { address }) }}</s-text>
          </template>
        </s-thing>
        <template #suffix>
          <s-flex v-if="pairing" :size="4" align="end" vertical>
            <span class="mx-figure code">{{ readableCode }}</span>
            <s-flex :size="8" :wrap="false" align="center">
              <s-text class="remaining" depth="3">{{ remaining }}</s-text>
              <s-button size="small" @click="run(remoteApi.closePairing)">
                {{ t("common.cancel") }}
              </s-button>
            </s-flex>
          </s-flex>
          <s-button v-else secondary type="primary" @click="run(remoteApi.openPairing)">
            {{ t("remote.pairing.button") }}
          </s-button>
        </template>
      </s-list-item>
    </s-list>

    <s-flex v-if="remote.state.clients.length" :size="8" vertical>
      <s-text strong>{{ t("remote.clients.title") }}</s-text>
      <s-list bordered>
        <s-list-item v-for="client in remote.state.clients" :key="client.id">
          <template #prefix>
            <app-icon :name="getPlatformIcon(client.platform)" size="1.5em" />
          </template>
          <s-thing :description="getPlatformName(client.platform)" :title="client.name" />
          <template #suffix>
            <s-flex :wrap="false" align="center">
              <s-tag v-if="client.connected" size="small" type="primary">
                {{ t("remote.clients.connected") }}
              </s-tag>
              <s-popconfirm
                :negative-button-props="{ secondary: true }"
                :positive-button-props="{ type: 'error' }"
                @positive-click="run(() => remoteApi.revoke(client.id))">
                <template #trigger>
                  <s-button size="small">{{ t("remote.clients.revoke") }}</s-button>
                </template>
                {{ t("remote.clients.revokeConfirm", { name: client.name }) }}
              </s-popconfirm>
            </s-flex>
          </template>
        </s-list-item>
      </s-list>
    </s-flex>

    <s-text depth="3">{{ t("remote.sharing.hint") }}</s-text>
  </s-flex>
</template>

<style lang="sass" scoped>
.name
  width: 220px

.code
  white-space: nowrap
  font-size: 30px
  line-height: 1.1
  letter-spacing: .06em
  color: var(--mx-brand)
  user-select: text

.remaining
  font-variant-numeric: tabular-nums
</style>
