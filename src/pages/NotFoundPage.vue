<template>
  <article>
    <p class="page-crumbs">{{ notFoundPath }}</p>
    <h1 class="page-h1">Page not found</h1>
    <p class="back">
      <router-link :to="routes.home">{{ home.name }}</router-link>
    </p>
  </article>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import { useHead } from "@unhead/vue";
import { homeModel } from "@/site/models";
import { displayPath, routes } from "@/site/paths";

const home = homeModel();
const route = useRoute();

/** The missing path, shown the way file pages show theirs: "/nope" → "~/nope" */
const notFoundPath = computed(() => displayPath(route.path));

useHead({ title: "404", meta: [{ name: "robots", content: "noindex" }] });
</script>

<style scoped>
.back {
  margin-top: 12px;
}
</style>
