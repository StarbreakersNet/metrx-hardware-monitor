import js from "@eslint/js";
import eslintConfigPrettier from "@vue/eslint-config-prettier";
import pluginVue from "eslint-plugin-vue";
import globals from "globals";

export default [
  {
    // Le site a ses propres règles, dans site/
    ignores: ["dist/**", "src-tauri/**", "node_modules/**", ".yarn/**", "site/**"],
  },
  js.configs.recommended,
  ...pluginVue.configs["flat/recommended"],
  eslintConfigPrettier,
  {
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.browser,
      },
    },
    rules: {
      "vue/require-default-prop": "off",
      "vue/multi-word-component-names": "off",
    },
  },
  {
    // Scripts exécutés par Node / Bun (configs, sidecar)
    files: ["*.config.js", "src-sidecar/**/*.js", ".github/scripts/**/*.js"],
    languageOptions: {
      globals: {
        ...globals.node,
        Bun: "readonly",
      },
    },
  },
];
