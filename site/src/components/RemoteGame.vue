<script setup lang="ts">
const WIDTH = 860;
const BEHIND = "M0 250L90 150 170 220 280 110 400 230 520 140 640 235 760 130 860 250V340H0z";
const FRONT = "M0 290L120 220 250 280 390 200 540 285 690 215 860 290V340H0z";

const { time, isOn, code } = defineProps<{
  time: number;
  isOn: boolean;
  code?: { label: string; value: string };
}>();

function scroll(speed: number) {
  return `translate(${-((time * speed) % WIDTH)} 0)`;
}
</script>

<template>
  <svg class="remote-game" viewBox="0 0 860 432" aria-hidden="true">
    <defs>
      <clipPath id="remote-game-screen">
        <rect x="14" y="14" width="832" height="340" rx="12" />
      </clipPath>
    </defs>
    <path class="remote-game-case" d="M370 360h120l16 56h-152z" />
    <rect class="remote-game-case" x="290" y="412" width="280" height="16" rx="8" />
    <rect class="remote-game-case" width="860" height="368" rx="24" />
    <g v-if="isOn" clip-path="url(#remote-game-screen)">
      <rect class="remote-game-sky" width="860" height="360" />
      <circle class="remote-game-sun" cx="610" cy="150" r="92" />
      <g class="remote-game-behind" :transform="scroll(16)">
        <path :d="BEHIND" />
        <path :d="BEHIND" :transform="`translate(${WIDTH} 0)`" />
      </g>
      <g class="remote-game-front" :transform="scroll(48)">
        <path :d="FRONT" />
        <path :d="FRONT" :transform="`translate(${WIDTH} 0)`" />
      </g>
      <rect class="remote-game-road" y="288" width="860" height="72" />
      <path class="remote-game-stripes" d="M0 326H860" :stroke-dashoffset="(time * 330) % 110" />
      <g :transform="`translate(150 ${244 + Math.sin(time * 9) * 1.6})`">
        <path
          class="remote-game-car"
          d="M6 44c0-14 10-18 34-20l30-20c6-4 12-4 20-4h26c12 0 18 4 26 12l12 12c22 2 34 8 34 22v8c0 6-4 8-10 8H16c-6 0-10-4-10-8z" />
        <path
          class="remote-game-glass"
          d="M60 24l20-13c3-2 6-2 9-2h9v15zM106 9h12c8 0 12 3 17 8l7 7h-36z" />
        <g v-for="x in [48, 146]" :key="x" :transform="`translate(${x} 60)`">
          <circle class="remote-game-road" r="19" />
          <circle class="remote-game-sky" r="8" />
        </g>
      </g>
      <g v-if="code" class="remote-game-code">
        <rect x="250" y="102" width="360" height="150" rx="20" />
        <text x="430" y="146" font-size="21">{{ code.label }}</text>
        <text class="remote-game-digits" x="430" y="214" font-size="58">{{ code.value }}</text>
      </g>
    </g>
  </svg>
</template>

<style lang="scss" scoped>
@use "@/assets/variables";

.remote-game {
  display: block;
  width: 100%;
  height: auto;
}

.remote-game-case {
  fill: variables.$deep;
}

.remote-game-sky {
  fill: variables.$sun;
}

.remote-game-sun {
  fill: #fff1cf;
}

.remote-game-behind {
  fill: #ee7a3b;
}

.remote-game-front {
  fill: variables.$red;
}

.remote-game-road {
  fill: #3b0c14;
}

.remote-game-stripes {
  stroke: variables.$sun;
  stroke-width: 7;
  stroke-dasharray: 60 50;
}

.remote-game-car {
  fill: variables.$bright;
}

.remote-game-glass {
  fill: variables.$deep;
}

.remote-game-code {
  fill: variables.$ink;
  text-anchor: middle;

  rect {
    fill: #fff;
  }
}

.remote-game-digits {
  font-family: variables.$title-font;
  font-weight: 700;
  letter-spacing: 0.12em;
}
</style>
