<script setup lang="ts">
import { usePlayback } from "@/composables/usePlayback";
import { useSite } from "@/composables/useSite";

const PLAY_PATH = "M5 3.2L17.5 10L5 16.8z";
const PAUSE_PATH = "M4 3h4.2v14H4zM11.8 3H16v14h-4.2z";

const { text } = useSite();
const isPlaying = usePlayback();

function toggle() {
  isPlaying.value = !isPlaying.value;
}
</script>

<template>
  <button
    type="button"
    class="playback-toggle"
    :aria-label="isPlaying ? text.controls.pause : text.controls.play"
    @click="toggle()">
    <svg class="playback-toggle-icon" viewBox="0 0 20 20" aria-hidden="true">
      <path :d="isPlaying ? PAUSE_PATH : PLAY_PATH" />
    </svg>
  </button>
</template>

<style lang="scss" scoped>
@use "@/assets/variables";

.playback-toggle {
  display: grid;
  flex: none;
  place-items: center;
  width: 54px;
  height: 54px;
  padding: 0;
  border-radius: 15px;
  box-shadow: inset 0 0 0 2px color-mix(in srgb, currentcolor 30%, transparent);
  transition:
    box-shadow 0.25s,
    transform 0.25s variables.$lid;

  &:active {
    transform: scale(0.94);
  }

  @media (hover: hover) {
    &:hover {
      box-shadow: inset 0 0 0 2px currentcolor;
    }
  }
}

.playback-toggle-icon {
  width: 20px;
  height: 20px;
  fill: currentcolor;
}
</style>
