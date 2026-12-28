<script setup>
import remoteApi from "@/api/remote";
import SAlert from "@/components/c/sAlert.vue";
import SButton from "@/components/c/sButton.vue";
import SFlex from "@/components/c/sFlex.vue";
import SInput from "@/components/c/sInput.vue";
import SInputOtp from "@/components/c/sInputOtp.vue";
import SList from "@/components/c/sList.vue";
import SListItem from "@/components/c/sListItem.vue";
import SModal from "@/components/c/sModal.vue";
import SSpin from "@/components/c/sSpin.vue";
import SText from "@/components/c/sText.vue";
import SThing from "@/components/c/sThing.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { getPlatformIcon, getPlatformName } from "@/models/platforms";
import { useRemoteStore } from "@/stores/remote";
import { computed, nextTick, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

const CODE_LENGTH = 6;

const showModel = defineModel("show", {
  type: Boolean,
  default: false,
});
const emit = defineEmits(["added"]);

const remote = useRemoteStore();
const { t } = useI18n();

const address = ref("");
const target = ref(null);
const code = ref([]);
const error = ref(null);
const pairing = ref(false);
const codeStep = ref(null);

const found = computed(() => {
  const knownIds = remote.machines.map(machine => machine.id);

  return remote.state.discovered.filter(machine => !knownIds.includes(machine.id));
});

watch(showModel, visible => {
  if (visible) {
    reset();
    address.value = "";
    remoteApi.startDiscovery().catch(reason => (error.value = String(reason)));
  } else {
    remoteApi.stopDiscovery();
  }
});

function reset() {
  target.value = null;
  code.value = [];
  error.value = null;
}

function selectAddress() {
  const value = address.value.trim();

  if (value) {
    select({ name: value, address: value });
  }
}

function select(machine) {
  reset();
  target.value = machine;
}

async function pair() {
  pairing.value = true;
  error.value = null;

  try {
    const id = await remoteApi.pair(target.value.address, code.value.join(""));

    showModel.value = false;
    emit("added", id);
  } catch (reason) {
    error.value = String(reason);
    code.value = [];
  } finally {
    pairing.value = false;
  }

  if (error.value) {
    await nextTick();
    codeStep.value?.$el.querySelector("input")?.focus();
  }
}
</script>

<template>
  <s-modal
    v-model:show="showModel"
    :style="{ width: 'min(520px, calc(100vw - 32px))' }"
    :title="target ? t('remote.add.codeTitle', { name: target.name }) : t('remote.add.title')"
    preset="card"
    size="small">
    <s-flex v-if="!target" size="large" vertical>
      <s-text depth="3">{{ t("remote.add.intro") }}</s-text>
      <s-alert v-if="error" type="error">{{ t(`remote.errors.${error}`) }}</s-alert>
      <s-list bordered clickable hoverable>
        <s-list-item v-for="machine in found" :key="machine.id" @click="select(machine)">
          <template #prefix>
            <app-icon :name="getPlatformIcon(machine.platform)" size="1.5em" />
          </template>
          <s-thing
            :description="`${getPlatformName(machine.platform)} · ${machine.address}`"
            :title="machine.name" />
          <template #suffix>
            <s-button secondary size="small" type="primary" @click.stop="select(machine)">
              {{ t("remote.add.choose") }}
            </s-button>
          </template>
        </s-list-item>
        <s-list-item class="searching">
          <template #prefix>
            <s-spin :size="18" />
          </template>
          <s-text depth="3">{{ t("remote.add.searching") }}</s-text>
        </s-list-item>
      </s-list>
      <form @submit.prevent="selectAddress()">
        <s-flex :size="8" :wrap="false">
          <s-input
            v-model:value="address"
            :aria-label="t('remote.add.address')"
            :placeholder="t('remote.add.addressPlaceholder')" />
          <s-button :disabled="!address.trim()" attr-type="submit">
            {{ t("remote.add.byAddress") }}
          </s-button>
        </s-flex>
      </form>
    </s-flex>

    <s-flex v-else ref="codeStep" align="center" class="code-step" size="large" vertical>
      <s-text class="code-hint">{{ t("remote.add.codeHint", { name: target.name }) }}</s-text>
      <s-input-otp
        v-model:value="code"
        :allow-input="value => !value || /^\d$/.test(value)"
        :aria-label="t('remote.add.code')"
        :disabled="pairing"
        :length="CODE_LENGTH"
        :status="error ? 'error' : undefined"
        size="large"
        @finish="pair()" />
      <s-text v-if="error" role="alert" type="error">
        {{ t(`remote.errors.${error}`, { name: target.name }) }}
      </s-text>
    </s-flex>

    <template v-if="target" #action>
      <s-flex justify="space-between">
        <s-button :disabled="pairing" @click="reset()">{{ t("common.back") }}</s-button>
        <s-button
          :disabled="code.join('').length < CODE_LENGTH"
          :loading="pairing"
          type="primary"
          @click="pair()">
          {{ t("remote.add.connect") }}
        </s-button>
      </s-flex>
    </template>
  </s-modal>
</template>

<style lang="sass" scoped>
.searching
  cursor: default

.code-step
  padding: 12px 0 8px

.code-hint
  max-width: 34em
  text-align: center
  text-wrap: balance
</style>
