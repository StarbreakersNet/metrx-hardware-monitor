import { effectScope } from "vue";

/** Une seule instance d'un composable pour toute l'application, créée au premier appel */
export function createSharedState(factory) {
  let state = null;

  return () => {
    state ??= effectScope(true).run(factory);
    return state;
  };
}
