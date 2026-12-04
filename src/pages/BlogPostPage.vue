<template>
  <article>
    <file-breadcrumb :path="file" />

    <header class="head">
      <h1 class="page-h1">{{ model.title }}</h1>
      <p class="page-mute meta">
        <time :datetime="model.date">{{ formattedDate }}</time>
        <span aria-hidden="true"> · </span>
        <span>{{ model.readingTime }} min read</span>
      </p>
      <p v-if="model.tags.length" class="page-mute tags">{{ model.tags.join(" · ") }}</p>
      <img v-if="model.coverImage" :src="model.coverImage" alt="" class="cover" />
    </header>

    <!-- Rendered at build time from content/blog (gen:blog), not user input -->
    <!-- eslint-disable-next-line vue/no-v-html -->
    <div class="prose" v-html="model.htmlContent" />

    <nav v-if="prev || next" class="pager" aria-label="More posts">
      <router-link v-if="prev" :to="prev.href" class="prev">{{ prev.title }}</router-link>
      <span v-else />
      <router-link v-if="next" :to="next.href" class="next">{{ next.title }}</router-link>
    </nav>
  </article>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useHead } from "@unhead/vue";
import FileBreadcrumb from "@/components/FileBreadcrumb.vue";
import { homeModel, type PostModel } from "@/site/models";
import { routes } from "@/site/paths";

/** A blog post; the router passes its model and its file's path (siteTree) */
const props = defineProps<{ model: PostModel; file: string }>();

// Posts in home order (newest first): prev is the newer one, next the older.
const posts = homeModel().posts;
const index = computed(() => posts.findIndex((p) => p.href === routes.post(props.model.slug)));
const prev = computed(() => (index.value > 0 ? posts[index.value - 1] : null));
const next = computed(() => (index.value >= 0 && index.value < posts.length - 1 ? posts[index.value + 1] : null));

/** "2026-03-30" → "30 March 2026", the same on the server and in every time zone */
const formattedDate = computed(() =>
  new Date(`${props.model.date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
);

// A computed head: the router reuses this component between posts, so the props change in place.
useHead(
  computed(() => ({
    title: props.model.title,
    meta: [
      { name: "description", content: props.model.description },
      { property: "og:title", content: props.model.title },
      { property: "og:description", content: props.model.description },
      { property: "og:type", content: "article" },
      ...(props.model.coverImage ? [{ property: "og:image", content: props.model.coverImage }] : []),
      { property: "article:published_time", content: props.model.date },
      ...props.model.tags.map((tag) => ({ property: "article:tag", content: tag }))
    ]
  }))
);
</script>

<style scoped>
.head {
  margin-bottom: 32px;
}
.meta {
  margin-top: 4px;
}
.cover {
  width: 100%;
  margin-top: 24px;
  border-radius: 6px;
  object-fit: cover;
  max-height: 400px;
}
.pager {
  margin-top: 48px;
  padding-top: 16px;
  border-top: 1px solid var(--rule);
  display: flex;
  justify-content: space-between;
  gap: 16px;
}
.prev::before {
  content: "← ";
}
.next {
  text-align: right;
}
.next::after {
  content: " →";
}
</style>
