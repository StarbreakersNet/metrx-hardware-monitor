import { onBeforeUnmount, onMounted, reactive } from "vue";

/** Taille intérieure d'un élément (px). Garde la dernière connue quand sa page est en cache */
export function useElementSize(element) {
  const size = reactive({ width: 0, height: 0 });

  function setSize({ width, height }) {
    if (width) {
      Object.assign(size, { width, height });
    }
  }

  const resizeObserver = new ResizeObserver(([{ contentRect }]) => setSize(contentRect));

  onMounted(() => {
    // Sans attendre l'observateur : la première mise en page a déjà la bonne taille
    setSize(element.value.getBoundingClientRect());
    resizeObserver.observe(element.value);
  });
  onBeforeUnmount(() => resizeObserver.disconnect());

  return size;
}
