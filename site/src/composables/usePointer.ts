import { onBeforeUnmount, onMounted } from "vue";

/** Où est la souris, sans réactivité : à lire à chaque image. */
export function usePointer() {
  const pointer = {
    x: 0,
    y: 0,
    movedAt: -Infinity,
    /** A bougé il y a moins de `seconds` */
    isActive(seconds: number) {
      return performance.now() - pointer.movedAt < seconds * 1000;
    },
  };

  function follow(event: PointerEvent) {
    if (event.pointerType !== "touch") {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.movedAt = performance.now();
    }
  }

  onMounted(() => addEventListener("pointermove", follow, { passive: true }));
  onBeforeUnmount(() => removeEventListener("pointermove", follow));

  return pointer;
}
