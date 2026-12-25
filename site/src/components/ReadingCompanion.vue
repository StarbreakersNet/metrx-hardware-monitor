<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from "vue";
import ChipEye from "@/components/ChipEye.vue";
import { usePointer } from "@/composables/usePointer";
import { useSite } from "@/composables/useSite";
import { gazeToward, PINS, type Gaze } from "@/utils/chip";
import { clamp } from "@/utils/math";

const POINTER_SECONDS = 3;
const RESTING_GAZE: Gaze = [-0.6, 0.7];

const { text } = useSite();
const pointer = usePointer();
const buttonRef = useTemplateRef("buttonRef");

const isShown = ref(false);
const readPart = ref(0);
const gaze = ref<Gaze>(RESTING_GAZE);
const litPins = computed(() => Math.round(readPart.value * PINS.length));

let timer: ReturnType<typeof setTimeout> | undefined;

function followScroll() {
  const length = document.documentElement.scrollHeight - innerHeight;
  isShown.value = scrollY > innerHeight * 0.55;
  readPart.value = clamp(scrollY / Math.max(1, length));
}

function rest() {
  gaze.value = RESTING_GAZE;
}

function followPointer() {
  if (isShown.value && buttonRef.value && pointer.isActive(POINTER_SECONDS)) {
    gaze.value = gazeToward(buttonRef.value, pointer.x, pointer.y);
    clearTimeout(timer);
    timer = setTimeout(rest, POINTER_SECONDS * 1000);
  }
}

function goToTop() {
  scrollTo({ top: 0 });
}

onMounted(() => {
  followScroll();
  addEventListener("scroll", followScroll, { passive: true });
  addEventListener("resize", followScroll);
  addEventListener("pointermove", followPointer, { passive: true });
});

onBeforeUnmount(() => {
  removeEventListener("scroll", followScroll);
  removeEventListener("resize", followScroll);
  removeEventListener("pointermove", followPointer);
  clearTimeout(timer);
});
</script>

<template>
  <button
    ref="buttonRef"
    type="button"
    class="reading-companion"
    :class="{ 'reading-companion--shown': isShown }"
    :aria-label="text.controls.top"
    :inert="!isShown"
    @click="goToTop()">
    <chip-eye :gaze="gaze" :lid="0.15" :lit-pins="litPins" />
  </button>
</template>

<style lang="scss" scoped>
@use "@/assets/variables";

.reading-companion {
  position: fixed;
  top: 18px;
  right: 18px;
  z-index: 30;
  width: 56px;
  height: 56px;
  padding: 7px;
  border-radius: 15px;
  background: linear-gradient(#1d2e34, #0a1114);
  color: variables.$bright;
  opacity: 0;
  visibility: hidden;
  transform: translateY(-14px);
  transition:
    opacity 0.3s,
    transform 0.4s variables.$lid,
    visibility 0.3s;

  @media (max-width: variables.$narrow) {
    top: 12px;
    right: 12px;
    width: 50px;
    height: 50px;
    padding: 6px;
    border-radius: 14px;
  }
}

.reading-companion--shown {
  opacity: 1;
  visibility: visible;
  transform: none;

  @media (hover: hover) {
    &:hover {
      transform: translateY(-2px);
    }
  }
}
</style>
