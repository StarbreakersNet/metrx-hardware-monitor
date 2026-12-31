import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  // GitHub Pages sert le site d'un projet sous /<dépôt>/ ; le workflow donne le chemin exact
  base: process.env.SITE_BASE ?? "/",
  plugins: [vue()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  // Les noms du mur de données viennent des textes de l'app, au-dessus de ce dossier
  server: { fs: { allow: [".."] } },
  build: {
    target: ["es2021", "chrome105", "safari15"],
    // three.js, chargé après la page
    chunkSizeWarningLimit: 650,
  },
});
