import { onBeforeUnmount, onMounted, ref, watch } from "vue";

const REST = { x: -0.25, y: 0.55 };
const REFRESH = 1500;

/** Tourne l'œil de la puce (`chip`) vers la tuile `tileId`, ou vers le bas quand tout est calme */
export function useGaze(chip, tileId) {
  const gaze = ref(REST);
  let timer = null;

  function look() {
    const tiles = [...document.querySelectorAll("[data-tiles]")];
    const tile = tiles.find(item => item.dataset.tiles.split(" ").includes(tileId.value));

    if (!tileId.value || !tile || !chip.value) {
      gaze.value = REST;
      return;
    }

    const from = (chip.value.$el ?? chip.value).getBoundingClientRect();
    const to = tile.getBoundingClientRect();
    const x = to.left + to.width / 2 - (from.left + 13);
    const y = to.top + to.height / 2 - (from.top + 13);
    const distance = Math.hypot(x, y) || 1;

    gaze.value = { x: x / distance, y: y / distance };
  }

  watch(tileId, look, { flush: "post" });
  onMounted(() => {
    timer = setInterval(look, REFRESH);
  });
  onBeforeUnmount(() => clearInterval(timer));

  return { gaze };
}
