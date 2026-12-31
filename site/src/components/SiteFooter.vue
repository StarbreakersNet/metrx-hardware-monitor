<script setup lang="ts">
import BrandLogo from "@/components/BrandLogo.vue";
import { useSite } from "@/composables/useSite";
import { ISSUES_URL, RELEASES_URL, REPOSITORY_URL } from "@/utils/links";
import { otherLocale, urlOf } from "@/utils/locale";

const { locale, text } = useSite();
const target = otherLocale(locale);
</script>

<template>
  <footer class="site-footer">
    <div class="site-footer-content">
      <brand-logo class="site-footer-logo" is-on-dark />
      <div class="site-footer-links">
        <a class="site-footer-link" :href="RELEASES_URL">{{ text.footer.releases }}</a>
        <a class="site-footer-link" :href="REPOSITORY_URL">{{ text.footer.code }}</a>
        <a class="site-footer-link" :href="ISSUES_URL">{{ text.footer.issue }}</a>
        <a class="site-footer-link" :href="urlOf(target)" :hreflang="target" :lang="target">
          {{ text.nav.language }}
        </a>
      </div>
      <p class="site-footer-note">{{ text.footer.note }}</p>
    </div>
  </footer>
</template>

<style lang="scss" scoped>
@use "@/assets/mixins";
@use "@/assets/variables";

.site-footer {
  padding: 44px 0 50px;
  background: variables.$night;
  color: variables.$night-text;
}

.site-footer-content {
  @include mixins.page;

  display: flex;
  flex-wrap: wrap;
  gap: 16px 40px;
  align-items: center;
  justify-content: space-between;
}

.site-footer-logo {
  height: 42px;
}

.site-footer-links {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 26px;
}

.site-footer-link {
  @include mixins.menu-link;
}

.site-footer-note {
  width: 100%;
  max-width: none;
  color: variables.$night-soft;
  font-size: 15px;
}
</style>
