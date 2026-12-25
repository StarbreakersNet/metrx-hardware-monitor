import { globalIgnores } from "eslint/config";
import { defineConfigWithVueTs, vueTsConfigs } from "@vue/eslint-config-typescript";
import pluginVue from "eslint-plugin-vue";
import skipFormatting from "@vue/eslint-config-prettier/skip-formatting";

// Les mêmes règles que les sites de Miroar et de Baskul
export default defineConfigWithVueTs(
  { name: "site/files-to-lint", files: ["**/*.{ts,vue}"] },
  globalIgnores(["**/dist/**"]),
  pluginVue.configs["flat/essential"],
  vueTsConfigs.recommended,
  {
    name: "site/conventions",
    files: ["src/**/*.{ts,vue}"],
    rules: {
      "vue/block-order": ["error", { order: ["script", "template", "style"] }],
      "vue/block-lang": ["error", { script: { lang: "ts" }, style: { lang: "scss" } }],
      "vue/component-api-style": ["error", ["script-setup"]],
      "vue/component-name-in-template-casing": ["error", "kebab-case"],
      "vue/no-empty-component-block": "error",
      "vue/prefer-use-template-ref": "error",
      "vue/no-unused-refs": "error",
      "vue/no-undef-components": "error",
      "vue/define-props-declaration": ["error", "type-based"],
      "vue/define-props-destructuring": "error",
      "vue/define-emits-declaration": ["error", "type-literal"],
      "vue/attribute-hyphenation": ["error", "always"],
      "vue/prefer-true-attribute-shorthand": "error",
      "vue/v-on-handler-style": ["error", "inline"],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { regex: "^@/.*\\.ts$", message: "Importer sans l'extension .ts" },
            { regex: "^\\.{1,2}/(?!\\.\\./\\.\\./locales/)", message: "Importer par l'alias @/" },
          ],
        },
      ],
      "no-console": ["error", { allow: ["warn", "error"] }],
      "no-continue": "error",
      "max-depth": ["error", 3],
      "func-style": ["error", "declaration"],
      "@typescript-eslint/consistent-type-definitions": ["error", "interface"],
    },
  },
  skipFormatting
);
