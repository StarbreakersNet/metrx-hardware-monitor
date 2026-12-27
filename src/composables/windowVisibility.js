import { onVisibilityChanged } from "@/api/window";
import { ref } from "vue";

/**
 * Faux quand la fenêtre est cachée dans le tray. Vient de Tauri et non de `document.hidden`, qui ne
 * change pas sous Windows quand la fenêtre est cachée.
 */
export const isWindowVisible = ref(true);

onVisibilityChanged(visible => {
  isWindowVisible.value = visible;
});
