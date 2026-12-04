<template>
  <site-layout>
    <router-view />
  </site-layout>
</template>

<script setup lang="ts">
import { useHead } from "@unhead/vue";
import SiteLayout from "@/components/SiteLayout.vue";
import { useTheme } from "@/theme/useTheme";
import { homeModel, siteDescription } from "@/site/models";

// Apply the stored theme (migrating old values) on app startup
useTheme();

const home = homeModel();

// Site-wide head: pages set their own title (and may override the description).
useHead({
  htmlAttrs: { lang: "en" },
  titleTemplate: (title?: string) => (title ? `${title} · ${home.name}` : home.name),
  meta: [{ name: "description", content: siteDescription(home) }]
});
</script>
