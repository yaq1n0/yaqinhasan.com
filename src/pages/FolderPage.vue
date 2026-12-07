<template>
  <article>
    <file-breadcrumb :path="dir" />

    <h1 class="page-h1 title">{{ title }}</h1>

    <!-- Dev mode only, after mount: /projects lists the joke projects first, as home does -->
    <project-list v-if="showJokes && model.kind === 'projects'" :items="model.joke" joke class="jokes" />

    <!-- Home's section for this folder, expanded: every file, each linking to its page (experience: with an overview of it) -->
    <experience-overview v-if="model.kind === 'experience'" :items="model.items" />
    <project-list v-else-if="model.kind === 'projects'" :items="model.items" />
    <post-list v-else :items="model.items" expanded />
  </article>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useHead } from "@unhead/vue";
import FileBreadcrumb from "@/components/FileBreadcrumb.vue";
import ExperienceOverview from "@/components/lists/ExperienceOverview.vue";
import ProjectList from "@/components/lists/ProjectList.vue";
import PostList from "@/components/lists/PostList.vue";
import type { FolderModel } from "@/site/models";
import { useDevMode } from "@/composables/useDevMode";

/** A folder of the site tree (/projects); the router passes its model, its path ("/projects/") and its title (siteTree) */
const props = defineProps<{ model: FolderModel; dir: string; title: string }>();

// A computed head: the router reuses this component between folders, so the props change in place.
useHead(computed(() => ({ title: props.title, meta: [{ name: "description", content: props.model.description }] })));

// Dev mode's joke projects: shown after mount only (useDevMode), so hydration matches.
const { shown: showJokes } = useDevMode();
</script>

<style scoped>
.title {
  margin-bottom: 28px;
}
.jokes {
  margin-bottom: 14px;
}
@media print {
  .jokes {
    display: none;
  }
}
</style>
