<script setup>
/**
 * La puce éveillée. Même dessin que les fichiers du logo (grille de 64), avec un œil qui vit :
 * il regarde (`gaze`), cligne (`alive`), se ferme (`closed`) et prend la couleur d'un état (`level`).
 */
import { computed, onBeforeUnmount, onMounted, ref, useId } from "vue";

const props = defineProps({
  size: { type: Number, default: 64 },
  // Direction du regard, de -1 à 1 sur chaque axe
  gaze: { type: Object, default: () => ({ x: 0.8, y: -0.8 }) },
  closed: { type: Boolean, default: false },
  alive: { type: Boolean, default: false },
  level: { type: String, default: "normal" },
  muted: { type: Boolean, default: false },
});

const maskId = useId();
const blinking = ref(false);
let blinkTimer = null;

const PINS = [15.5, 28.5, 41.5];
const pins = PINS.flatMap(position => [
  { x: position, y: 0, width: 7, height: 10 },
  { x: position, y: 54, width: 7, height: 10 },
  { x: 0, y: position, width: 10, height: 7 },
  { x: 54, y: position, width: 10, height: 7 },
]);

const eyeTransform = computed(() => (props.closed || blinking.value ? "scaleY(.14)" : "scaleY(1)"));
const glintTransform = computed(() => {
  const clamp = value => Math.max(-1, Math.min(1, value));

  return `translate(${clamp(props.gaze.x) * 6}px, ${clamp(props.gaze.y) * 6}px)`;
});

function scheduleBlink() {
  blinkTimer = setTimeout(
    () => {
      blinking.value = true;
      blinkTimer = setTimeout(() => {
        blinking.value = false;
        scheduleBlink();
      }, 130);
    },
    4500 + Math.random() * 5000
  );
}

onMounted(() => {
  if (props.alive && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    scheduleBlink();
  }
});
onBeforeUnmount(() => clearTimeout(blinkTimer));
</script>

<template>
  <svg
    :class="['chip-mark', `is-${props.level}`, { 'is-muted': props.muted }]"
    :height="props.size"
    :width="props.size"
    aria-hidden="true"
    viewBox="0 0 64 64">
    <mask :id="maskId">
      <rect fill="#fff" height="64" width="64" />
      <rect
        :style="{ transform: eyeTransform }"
        class="eye"
        fill="#000"
        height="28"
        rx="8"
        width="28"
        x="18"
        y="18" />
    </mask>
    <rect v-for="(pin, index) in pins" :key="index" v-bind="pin" class="body" rx="2.2" />
    <rect :mask="`url(#${maskId})`" class="body" height="48" rx="11.5" width="48" x="8" y="8" />
    <rect
      :class="{ hidden: props.closed || blinking }"
      :style="{ transform: glintTransform }"
      class="glint"
      height="10"
      rx="3.2"
      width="10"
      x="27"
      y="27" />
  </svg>
</template>

<style lang="sass" scoped>
.chip-mark
  display: block
  flex-shrink: 0
  overflow: visible

.body
  fill: var(--mx-brand)

.is-muted .body
  fill: var(--mx-muted)

.eye
  transform-origin: 32px 34px
  transition: transform .13s ease-in-out

.glint
  fill: var(--mx-glint)
  transition: transform .5s cubic-bezier(.3, 1.3, .5, 1), fill .3s, opacity .1s

  &.hidden
    opacity: 0

.is-warning .glint
  fill: var(--mx-warning)

.is-error .glint
  fill: var(--mx-danger)
</style>
