<script setup lang="ts">
import BrandLogo from "@/components/BrandLogo.vue";
import { useSite } from "@/composables/useSite";
import { otherLocale, urlOf } from "@/utils/locale";

const { locale, text } = useSite();
const target = otherLocale(locale);
</script>

<template>
  <header class="site-nav">
    <brand-logo class="site-nav-logo" is-on-dark />
    <nav class="site-nav-links" :aria-label="text.nav.label">
      <a class="site-nav-link site-nav-link--wide" href="#dashboard">{{ text.nav.dashboard }}</a>
      <a class="site-nav-link site-nav-link--wide" href="#remote">{{ text.nav.remote }}</a>
      <a class="site-nav-link site-nav-link--wide" href="#thresholds">{{ text.nav.thresholds }}</a>
      <a class="site-nav-link site-nav-link--wide" href="#data">{{ text.nav.data }}</a>
      <a class="site-nav-link site-nav-link--wide" href="#story">{{ text.nav.story }}</a>
      <a class="site-nav-link" href="#download">{{ text.nav.download }}</a>
      <a class="site-nav-link" :href="urlOf(target)" :hreflang="target" :lang="target">
        {{ text.nav.language }}
      </a>
    </nav>
  </header>
</template>

<style lang="scss" scoped>
@use "@/assets/mixins";
@use "@/assets/variables";

.site-nav {
  display: flex;
  gap: 24px;
  align-items: center;
  justify-content: space-between;
  padding: 22px variables.$gutter;
}

.site-nav-logo {
  height: 40px;
}

.site-nav-links {
  display: flex;
  gap: 4px clamp(14px, 2vw, 26px);
}

.site-nav-link {
  @include mixins.menu-link;

  white-space: nowrap;
}

@media (max-width: variables.$narrow) {
  .site-nav {
    padding-block: 14px;
  }

  .site-nav-logo {
    height: 34px;
  }

  .site-nav-link--wide {
    display: none;
  }
}
</style>
