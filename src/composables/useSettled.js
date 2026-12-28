import { onScopeDispose, reactive, watch } from "vue";

/**
 * Suit les valeurs de `source` (un objet), chacune seulement après être restée la même pendant
 * `delay` : un seuil franchi un instant ne change pas l'affichage.
 */
export function useSettled(source, delay) {
  const settled = reactive({});
  const pending = {};

  function forget(key) {
    clearTimeout(pending[key]?.timer);
    delete pending[key];
  }

  watch(
    source,
    values => {
      Object.entries(values).forEach(([key, value]) => {
        if (pending[key]?.value !== value) {
          forget(key);
          pending[key] = { value, timer: setTimeout(() => (settled[key] = value), delay) };
        }
      });
      Object.keys(pending)
        .filter(key => !(key in values))
        .forEach(key => {
          forget(key);
          delete settled[key];
        });
    },
    { immediate: true }
  );
  onScopeDispose(() => Object.keys(pending).forEach(forget));

  return settled;
}
