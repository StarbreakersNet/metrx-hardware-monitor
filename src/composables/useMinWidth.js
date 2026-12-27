import { onBeforeUnmount, onMounted, ref } from "vue";

/** Vrai tant que l'élément, ou le composant, fait au moins cette largeur */
export function useMinWidth(element, minWidth) {
  const isWide = ref(true);
  const resizeObserver = new ResizeObserver(([{ contentRect }]) => {
    // Largeur nulle : la page est en cache, hors de l'écran
    if (contentRect.width) {
      isWide.value = contentRect.width >= minWidth;
    }
  });

  onMounted(() => resizeObserver.observe(element.value.$el ?? element.value));
  onBeforeUnmount(() => resizeObserver.disconnect());

  return isWide;
}
