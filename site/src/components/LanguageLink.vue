<script setup lang="ts">
import { useSite } from "@/composables/useSite";
import { rememberLanguage } from "@/utils/language";
import { otherLocale, urlOf } from "@/utils/locale";

const { locale, text } = useSite();
const target = otherLocale(locale);
</script>

<template>
  <a :href="urlOf(target)" :hreflang="target" :lang="target" @click="rememberLanguage(target)">
    {{ text.nav.language }}
  </a>
</template>
