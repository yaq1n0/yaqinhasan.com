<template>
  <div>
    <file-breadcrumb :path="file" class="no-print" />
    <cv-document :model="model" />
  </div>
</template>

<script setup lang="ts">
import { useHead } from "@unhead/vue";
import FileBreadcrumb from "@/components/FileBreadcrumb.vue";
import CvDocument from "@/components/CvDocument.vue";
import type { CvPageModel } from "@/site/models";

/** The CV; the router passes its model and its file's path, cv.json (siteTree) */
defineProps<{ model: CvPageModel; file: string }>();

useHead({ title: "CV" });
</script>

<style scoped>
@media print {
  .no-print {
    display: none !important;
  }
}
</style>
