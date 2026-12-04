<template>
  <article>
    <file-breadcrumb :path="file" />

    <template v-if="model.kind === 'role'">
      <header>
        <div class="page-row">
          <h1 class="page-h1">{{ model.company }}</h1>
          <span class="page-when">{{ model.dates }}</span>
        </div>
        <p class="page-mute">{{ model.role }}</p>
        <p v-if="model.summary" class="page-desc">{{ model.summary }}</p>
      </header>
      <ul class="page-bullets body">
        <li v-for="(bullet, i) in model.bullets" :key="i">{{ bullet }}</li>
      </ul>
    </template>

    <template v-else>
      <header>
        <div class="page-row">
          <h1 class="page-h1">{{ model.institution }}</h1>
          <span class="page-when">{{ model.period }}</span>
        </div>
        <p class="page-mute">{{ model.degree }}</p>
      </header>
      <section v-if="model.courses.length" class="body">
        <h2 class="page-h2">Courses</h2>
        <ul class="page-bullets">
          <li v-for="course in model.courses" :key="course">{{ course }}</li>
        </ul>
      </section>
    </template>
  </article>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useHead } from "@unhead/vue";
import FileBreadcrumb from "@/components/FileBreadcrumb.vue";
import type { ExperienceModel } from "@/site/models";

/** A role or education entry; the router passes its model and its file's path (siteTree) */
const props = defineProps<{ model: ExperienceModel; file: string }>();

// A computed head: the router reuses this component between experience pages, so the props change in place.
useHead(computed(() => ({ title: props.model.kind === "role" ? props.model.company : props.model.institution })));
</script>

<style scoped>
.body {
  margin-top: 32px;
}
</style>
