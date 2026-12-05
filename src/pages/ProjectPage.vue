<template>
  <article>
    <file-breadcrumb :path="file" />

    <header>
      <h1 class="page-h1">{{ model.name }}</h1>
      <p class="page-mute">{{ model.description }}</p>
      <p v-if="model.url" class="repo">
        <a :href="model.url">{{ displayUrl(model.url) }}</a>
      </p>
    </header>

    <!-- The project's README, synced from GitHub at build time (sync:github), not user input -->
    <!-- eslint-disable-next-line vue/no-v-html -->
    <div v-if="model.htmlDescription" class="prose readme" v-html="model.htmlDescription" />
  </article>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useHead } from "@unhead/vue";
import FileBreadcrumb from "@/components/FileBreadcrumb.vue";
import type { ProjectModel } from "@/site/models";

/** A curated project; the router passes its model and its file's path (siteTree) */
const props = defineProps<{ model: ProjectModel; file: string }>();

/** "https://github.com/yaq1n0/opl-py" → "github.com/yaq1n0/opl-py" */
const displayUrl = (url: string) => url.replace(/^https?:\/\//, "");

// A computed head: the router reuses this component between project pages, so the props change in place.
useHead(computed(() => ({ title: props.model.name, meta: [{ name: "description", content: props.model.description }] })));
</script>

<style scoped>
.repo {
  margin-top: 4px;
  font: 12.5px/1.6 var(--font-mono);
  color: var(--mute);
}
.repo a {
  color: inherit;
}
.readme {
  margin-top: 40px;
  padding-top: 32px;
  border-top: 1px solid var(--rule);
}
</style>
