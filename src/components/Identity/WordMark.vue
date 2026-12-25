<script setup>
/** Le nom, en Oxanium 700 converti en tracés (fichiers de l'identité) */
import wordmark from "@/assets/wordmark.json";

const props = defineProps({ height: { type: Number, default: 14 } });
const width = wordmark.w - wordmark.l - wordmark.r;
</script>

<template>
  <svg
    :height="props.height"
    :viewBox="`0 0 ${width} 690`"
    :width="(props.height * width) / 690"
    aria-label="Metrx"
    role="img">
    <path :d="wordmark.d" :transform="`translate(${-wordmark.l} 690)`" fill="currentColor" />
  </svg>
</template>
