<template>
  <!-- The path, quiet, atop a file or folder page: ~/projects/opl-py.md, ~/projects/. Each folder links to its page. -->
  <nav class="page-crumbs" aria-label="Breadcrumb">
    <router-link :to="routes.home">~</router-link>
    <template v-for="part in parts" :key="part.name"
      >/<router-link v-if="part.to" :to="part.to">{{ part.name }}</router-link
      ><span v-else aria-current="page">{{ part.name }}</span></template
    ><template v-if="isDir">/</template>
  </nav>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { dirRoute, routes } from "@/site/paths";

/** The page's path in the site tree: a file ("/projects/opl-py.md") or a folder ("/projects/") */
const props = defineProps<{ path: string }>();

const isDir = computed(() => props.path.endsWith("/"));

/** Every folder on the way links to its page; the last part is the page itself */
const parts = computed(() => {
  const names = props.path.split("/").filter(Boolean);
  return names.map((name, i) => {
    const isLast = i === names.length - 1;
    return { name, to: isLast ? undefined : dirRoute(`/${names.slice(0, i + 1).join("/")}/`) };
  });
});
</script>
