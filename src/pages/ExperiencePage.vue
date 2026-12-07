<template>
  <article>
    <file-breadcrumb :path="file" />

    <template v-if="model.kind === 'role'">
      <header>
        <div class="page-row">
          <h1 class="page-h1">{{ model.company }}<experience-meta :role="model.role" :product="model.product" /></h1>
          <span class="page-when">{{ nowOr(model.dates) }}</span>
        </div>
        <p v-if="model.summary" class="page-desc">{{ model.summary }}</p>
        <role-facets :focus="model.focus" :stack="model.stack" />
      </header>
      <ul class="page-bullets body">
        <li v-for="(bullet, i) in model.bullets" :key="i">{{ bullet }}</li>
      </ul>
    </template>

    <template v-else>
      <header>
        <div class="page-row">
          <h1 class="page-h1">{{ model.institution }}<experience-meta :role="model.degree" /></h1>
          <span class="page-when">{{ model.period }}</span>
        </div>
      </header>
      <section v-if="model.courses.length" class="body">
        <h2 class="page-h2">{{ copy.coursesHeading }}</h2>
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
import ExperienceMeta from "@/components/lists/ExperienceMeta.vue";
import RoleFacets from "@/components/lists/RoleFacets.vue";
import { useNowOr } from "@/composables/useNowOr";
import { experienceCopy as copy } from "@/data/copy/experience";
import type { ExperienceModel } from "@/site/models";

/** A role or education entry; the router passes its model and its file's path (siteTree) */
const props = defineProps<{ model: ExperienceModel; file: string }>();

// A computed head: the router reuses this component between experience pages, so the props change in place.
useHead(computed(() => ({ title: props.model.kind === "role" ? props.model.company : props.model.institution })));

const nowOr = useNowOr();
</script>

<style scoped>
.body {
  margin-top: 32px;
}
</style>
