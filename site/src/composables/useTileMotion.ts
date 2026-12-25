import { nextTick, type Ref } from "vue";

const EASING = "cubic-bezier(0.3, 0.9, 0.25, 1)";

function tilesIn(grid: HTMLElement) {
  return [...grid.querySelectorAll<HTMLElement>("[data-tile]")];
}

/** Fait glisser les tuiles de leur ancienne place à la nouvelle, largeur comprise. */
export function useTileMotion(gridRef: Readonly<Ref<HTMLElement | null>>, isReduced: Ref<boolean>) {
  async function rearrange(change: () => void, draggedKey?: string) {
    const grid = gridRef.value!;
    const before = new Map(
      tilesIn(grid).map(tile => [tile.dataset.tile, tile.getBoundingClientRect()])
    );
    change();
    await nextTick();
    if (!isReduced.value) {
      tilesIn(grid)
        .filter(tile => tile.dataset.tile !== draggedKey)
        .forEach(tile => slide(tile, before.get(tile.dataset.tile)));
    }
  }

  function slide(tile: HTMLElement, from?: DOMRect) {
    const to = tile.getBoundingClientRect();
    const options = { duration: 420, easing: EASING };
    if (!from) {
      tile.animate(
        [
          { opacity: 0, transform: "scale(0.9)" },
          { opacity: 1, transform: "none" },
        ],
        options
      );
      return;
    }
    const dx = from.left - to.left;
    const dy = from.top - to.top;
    if (Math.abs(dx) + Math.abs(dy) + Math.abs(from.width - to.width) > 1) {
      const start = `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, 1)`;
      tile.animate(
        [
          { transformOrigin: "0 0", transform: start },
          { transformOrigin: "0 0", transform: "none" },
        ],
        options
      );
    }
  }

  function settle(tile: HTMLElement, from: string) {
    if (!isReduced.value) {
      tile.animate([{ transform: from }, { transform: "none" }], { duration: 300, easing: EASING });
    }
  }

  return { rearrange, settle };
}
