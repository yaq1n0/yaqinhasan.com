<template>
  <!-- Projects as home lists them: the name (its page, else GitHub) over its one-liner -->
  <ul class="proj">
    <li v-for="p in items" :key="p.name">
      <router-link v-if="p.href" :to="p.href">{{ p.name }}</router-link>
      <a v-else :href="p.url">{{ p.name }}</a>
      <span class="page-mute">{{ p.description }}</span>
    </li>
  </ul>
</template>

<script setup lang="ts">
import type { HomeProjectItem } from "@/site/models";

defineProps<{ items: HomeProjectItem[] }>();
</script>

<style scoped>
.proj li span {
  display: block;
}
.proj li + li {
  margin-top: 14px;
}
</style>
