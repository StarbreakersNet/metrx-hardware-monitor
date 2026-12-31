import { ref, type Ref } from "vue";
import type { TileKey } from "@/utils/dashboard/samples";

interface Drag {
  tile: HTMLElement;
  pointerId: number;
  grabX: number;
  grabY: number;
  overKey?: TileKey;
}

interface TileDragOptions {
  /** Prend la place de la tuile survolée */
  swap: (key: TileKey, overKey: TileKey) => Promise<void>;
  drop: (tile: HTMLElement, from: string) => void;
}

/** La souris prend la tuile entière. Le doigt prend la poignée, pour laisser défiler la page. */
export function useTileDrag(
  gridRef: Readonly<Ref<HTMLElement | null>>,
  { swap, drop }: TileDragOptions
) {
  const draggedKey = ref<TileKey>();
  let drag: Drag | undefined;

  function start(event: PointerEvent) {
    const target = event.target as HTMLElement;
    const tile = target.closest<HTMLElement>("[data-tile]");
    const canGrab = event.pointerType !== "touch" || target.closest("[data-grip]");
    const isOtherButton = target.closest("button:not([data-grip])");
    if (tile && canGrab && !isOtherButton && !event.button) {
      const { left, top } = tile.getBoundingClientRect();
      drag = {
        tile,
        pointerId: event.pointerId,
        grabX: event.clientX - left,
        grabY: event.clientY - top,
      };
      draggedKey.value = tile.dataset.tile as TileKey;
      gridRef.value!.setPointerCapture(event.pointerId);
    }
  }

  function follow({ tile, grabX, grabY }: Drag, event: PointerEvent) {
    tile.style.transform = "";
    const { left, top } = tile.getBoundingClientRect();
    const x = event.clientX - grabX - left;
    const y = event.clientY - grabY - top;
    tile.style.transform = `translate(${x}px, ${y}px) rotate(1.2deg)`;
  }

  /** Avec les places de la grille, et non celles à l'écran : une tuile qui glisse ne compte pas. */
  function tileUnder(event: PointerEvent, dragged: HTMLElement) {
    const grid = gridRef.value!;
    const { left, top } = grid.getBoundingClientRect();
    const x = event.clientX - left;
    const y = event.clientY - top;
    return [...grid.querySelectorAll<HTMLElement>("[data-tile]")].find(
      tile =>
        tile !== dragged &&
        x > tile.offsetLeft &&
        x < tile.offsetLeft + tile.offsetWidth &&
        y > tile.offsetTop &&
        y < tile.offsetTop + tile.offsetHeight
    );
  }

  async function move(event: PointerEvent) {
    const current = drag;
    if (current && event.pointerId === current.pointerId) {
      const overKey = tileUnder(event, current.tile)?.dataset.tile as TileKey | undefined;
      const isNew = overKey && overKey !== current.overKey;
      current.overKey = overKey;
      if (isNew) {
        current.tile.style.transform = "";
        await swap(draggedKey.value!, overKey);
      }
      if (drag === current) {
        follow(current, event);
      }
    }
  }

  function end() {
    if (drag) {
      const { tile } = drag;
      const from = tile.style.transform;
      tile.style.transform = "";
      drag = undefined;
      draggedKey.value = undefined;
      drop(tile, from);
    }
  }

  return { draggedKey, start, move, end };
}
