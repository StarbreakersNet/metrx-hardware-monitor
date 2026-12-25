import js from "@eslint/js";
import eslintConfigPrettier from "@vue/eslint-config-prettier";
import pluginVue from "eslint-plugin-vue";
import globals from "globals";

export default [
  {
    ignores: ["dist/**", "src-tauri/**", "node_modules/**", ".yarn/**"],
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
    // Ces composants de Naive UI passent par leur wrapper, qui porte les valeurs par défaut de l'app
    files: ["src/**/*.vue"],
    ignores: ["src/components/c/**"],
    rules: {
      "vue/no-restricted-html-elements": [
        "error",
        ...[
          "avatar",
          "float-button",
          "popover",
          "progress",
          "switch",
          "tag",
          "thing",
          "tooltip",
        ].map(name => ({
          element: `n-${name}`,
          message: `Utilise <h-${name}> (src/components/c/).`,
        })),
      ],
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
