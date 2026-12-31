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
    // Un composant de Naive UI ne s'utilise que par son wrapper, qui porte les valeurs par défaut de l'app
    files: ["src/**/*.{js,vue}"],
    ignores: ["src/components/c/**"],
    rules: {
      "vue/no-undef-components": ["error", { ignorePatterns: ["^router-view$", "^i18n-t$"] }],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["naive-ui"],
              importNamePattern: "^N[A-Z]",
              message: "Utilise le wrapper s-* de src/components/c/, à créer s'il n'existe pas.",
            },
          ],
        },
      ],
    },
  },
  {
    // App.vue pose les providers de Naive UI (thème, langue, messages, barre de chargement)
    files: ["src/App.vue"],
    rules: {
      "no-restricted-imports": "off",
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
