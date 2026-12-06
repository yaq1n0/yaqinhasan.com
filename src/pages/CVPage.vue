<template>
  <div>
    <file-breadcrumb :path="file" class="no-print" />
    <cv-document :cv="cvData" />
  </div>
</template>

<script setup lang="ts">
import { useHead } from "@unhead/vue";
import FileBreadcrumb from "@/components/FileBreadcrumb.vue";
import CvDocument from "@/components/CvDocument.vue";
import { cvData } from "@/data/cvData";

/**
 * The router passes the CV's file path and model (siteTree). The model is the public CV (cv.json); the page
 * renders cvData instead, because the printed CV shows contact details while `looking` (see CvDocument).
 */
defineProps<{ file: string; model?: unknown }>();

useHead({ title: "CV" });
</script>

<style scoped>
@media print {
  .no-print {
    display: none !important;
  }
}
</style>
