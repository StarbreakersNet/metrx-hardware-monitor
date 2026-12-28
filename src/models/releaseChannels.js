const CHANNELS = [
  { label: "Stable", icon: "bolt-filled", pattern: /^\d+\.\d+\.\d+$/ },
  { label: "Beta", icon: "flask-filled", pattern: /^\d+\.\d+\.\d+-beta(\.\d+)?$/ },
  { label: "Alpha", icon: "radioactive-filled", pattern: /^\d+\.\d+\.\d+-alpha(\.\d+)?$/ },
];
const DEV = { label: "Dev", icon: "code" };

/**
 * Canal d'une version. Stable, Beta et Alpha viennent exclusivement des tags de release (voir
 * .github/workflows/release.yml) : tout le reste (ex : 0.0.0-dev) est une version de dev.
 */
export function getReleaseChannel(version) {
  return CHANNELS.find(({ pattern }) => pattern.test(version)) ?? DEV;
}
