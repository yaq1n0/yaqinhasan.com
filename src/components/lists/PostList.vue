<template>
  <!-- Posts, newest first: home shows each title with its year; a folder page (expanded) adds the full date and the summary -->
  <ul class="posts" :class="{ expanded }">
    <li v-for="post in items" :key="post.href">
      <div class="row">
        <router-link :to="post.href">{{ post.title }}</router-link>
        <time class="page-when" :datetime="post.date">{{ expanded ? longDate(post.date) : post.date.slice(0, 4) }}</time>
      </div>
      <p v-if="expanded" class="page-mute">{{ post.description }}</p>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { longDate, type HomePostItem } from "@/site/models";

defineProps<{ items: HomePostItem[]; expanded?: boolean }>();
</script>

<style scoped>
.row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
}
.posts li + li {
  margin-top: 8px;
}
.posts.expanded li + li {
  margin-top: 14px;
}
</style>
