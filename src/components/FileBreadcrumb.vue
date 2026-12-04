<template>
  <!-- The file's path, quiet, atop a file page: ~/projects/opl-py.md. Folders link to their home section. -->
  <nav class="page-crumbs" aria-label="Breadcrumb">
    <router-link :to="routes.home">~</router-link>
    <template v-for="part in parts" :key="part.name"
      >/<router-link v-if="part.to" :to="part.to">{{ part.name }}</router-link
      ><span v-else aria-current="page">{{ part.name }}</span></template
    >
  </nav>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { routes, sectionRoute, sections } from "@/site/paths";

/** The file's path in the site tree, e.g. "/projects/opl-py.md" */
const props = defineProps<{ path: string }>();

const parts = computed(() => {
  const names = props.path.split("/").filter(Boolean);
  return names.map((name, i) => {
    const isFile = i === names.length - 1;
    const dir = `/${names.slice(0, i + 1).join("/")}/`;
    const section = isFile ? undefined : sections.find((s) => "dir" in s && s.dir === dir);
    return { name, to: section ? sectionRoute(section.id) : undefined };
  });
});
</script>
