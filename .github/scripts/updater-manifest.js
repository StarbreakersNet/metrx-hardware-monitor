/**
 * Génère le `latest.json` lu par l'updater de Tauri, à partir des installeurs signés de build.yml.
 * S'arrête s'il manque un installeur ou une signature : sans eux, les versions installées sur cet OS
 * ne recevraient plus de mise à jour.
 *
 * Format : https://v2.tauri.app/plugin/updater/#static-json-file
 * L'updater cherche d'abord la clé `{os}-{arch}-{installeur}` puis `{os}-{arch}` : un .deb ne
 * doit donc jamais recevoir l'AppImage, d'où la clé dédiée `linux-x86_64-deb`.
 *
 * Usage : node .github/scripts/updater-manifest.js <dossier des installeurs> <version> <sortie>
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Installeur → plateformes de l'updater qui l'utilisent
const PLATFORMS = {
  "Metrx-Windows.exe": ["windows-x86_64", "windows-x86_64-nsis"],
  "Metrx-macOS.app.tar.gz": ["darwin-aarch64", "darwin-aarch64-app"],
  "Metrx-Linux.AppImage": ["linux-x86_64", "linux-x86_64-appimage"],
  "Metrx-Linux.deb": ["linux-x86_64-deb"],
};

const [folder, version, output] = process.argv.slice(2);
const repository = process.env.GITHUB_REPOSITORY;

if (!output || !repository) {
  console.error("Usage : GITHUB_REPOSITORY=… updater-manifest.js <dossier> <version> <sortie>");
  process.exit(1);
}

const platforms = {};

for (const [file, keys] of Object.entries(PLATFORMS)) {
  const path = join(folder, file);

  if (!existsSync(path) || !existsSync(`${path}.sig`)) {
    console.error(`Installeur ou signature manquant : ${file}`);
    process.exit(1);
  }

  for (const key of keys) {
    platforms[key] = {
      signature: readFileSync(`${path}.sig`, "utf8").trim(),
      // Le tag d'une version est son numéro
      url: `https://github.com/${repository}/releases/download/${version}/${file}`,
    };
  }
}

const manifest = { version, pub_date: new Date().toISOString(), platforms };

writeFileSync(output, JSON.stringify(manifest, null, 2) + "\n");
console.log(`✅ ${output} généré pour : ${Object.keys(platforms).join(", ")}`);
