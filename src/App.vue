<template>
  <site-layout>
    <router-view />
  </site-layout>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useHead } from "@unhead/vue";
import SiteLayout from "@/components/SiteLayout.vue";
import { useTheme } from "@/theme/useTheme";
import { homeModel, siteDescription } from "@/site/models";
import { useView } from "@/composables/useView";

// Apply the stored theme (migrating old values) on app startup
useTheme();

const home = homeModel();

// Site-wide head: pages set their own title (and may override the description).
useHead({
  htmlAttrs: { lang: "en" },
  titleTemplate: (title?: string) => (title ? `${title} · ${home.name}` : home.name),
  meta: [{ name: "description", content: siteDescription(home) }]
});

// Every page with a Markdown twin (its file in siteTree()) points agents at it.
const { pageFile } = useView();
useHead({
  link: computed(() =>
    pageFile.value?.path.endsWith(".md") ? [{ rel: "alternate", type: "text/markdown", href: pageFile.value.path, title: pageFile.value.title }] : []
  )
});
</script>
