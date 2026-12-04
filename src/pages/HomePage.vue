<template>
  <div class="home">
    <section :id="about.id" class="sec">
      <h2 class="page-h2">{{ about.label }}</h2>
      <p v-for="(para, i) in home.about" :key="i" class="para">{{ para }}</p>
    </section>

    <section :id="experience.id" class="sec">
      <h2 class="page-h2">
        <span>{{ experience.label }}</span
        ><span class="page-path">{{ displayPath(experience.dir) }}</span>
      </h2>
      <div v-for="item in home.experience" :key="item.href" class="job">
        <div class="page-row">
          <h3 class="page-h3">
            <router-link :to="item.href">{{ item.company }}</router-link>
          </h3>
          <span class="page-when">{{ item.period }}</span>
        </div>
        <p class="page-mute">{{ item.role }}</p>
        <p v-if="item.summary" class="page-desc">{{ item.summary }}</p>
      </div>
    </section>

    <section :id="projects.id" class="sec">
      <h2 class="page-h2">
        <span>{{ projects.label }}</span
        ><span class="page-path">{{ displayPath(projects.dir) }}</span>
      </h2>
      <ul class="proj">
        <li v-for="p in home.projects.featured" :key="p.name">
          <router-link v-if="p.href" :to="p.href">{{ p.name }}</router-link>
          <a v-else :href="p.url">{{ p.name }}</a>
          <span class="page-mute">{{ p.description }}</span>
        </li>
      </ul>
      <details v-if="home.projects.more.length" class="more">
        <summary>More projects</summary>
        <ul class="proj">
          <li v-for="p in home.projects.more" :key="p.name">
            <router-link v-if="p.href" :to="p.href">{{ p.name }}</router-link>
            <a v-else :href="p.url">{{ p.name }}</a>
            <span class="page-mute">{{ p.description }}</span>
          </li>
        </ul>
      </details>
      <!-- Dev mode only: the joke projects, linked to GitHub (they have no page) -->
      <ul v-if="showJokes" class="proj jokes">
        <li v-for="p in home.projects.joke" :key="p.name">
          <a :href="p.url">{{ p.name }}</a>
          <span class="page-mute">{{ p.description }}</span>
        </li>
      </ul>
    </section>

    <section :id="writing.id" class="sec">
      <h2 class="page-h2">
        <span>{{ writing.label }}</span
        ><span class="page-path">{{ displayPath(writing.dir) }}</span>
      </h2>
      <ul class="posts">
        <li v-for="post in home.posts" :key="post.href">
          <router-link :to="post.href">{{ post.title }}</router-link>
          <time class="page-when" :datetime="post.date">{{ post.date.slice(0, 4) }}</time>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useHead } from "@unhead/vue";
import { useDevMode } from "@/composables/UseDevMode";
import { personJsonLd, type HomeModel } from "@/site/models";
import { displayPath, sections, type SectionId } from "@/site/paths";

/** The router passes the home model (siteTree: /index.md) and its file's path */
const props = defineProps<{ model: HomeModel; file: string }>();
const home = props.model;

// schema.org Person, from the same model the page shows
useHead({ script: [{ type: "application/ld+json", innerHTML: JSON.stringify(personJsonLd(home)) }] });

const section = <Id extends SectionId>(id: Id) => sections.find((s) => s.id === id) as Extract<(typeof sections)[number], { id: Id }>;
const about = section("about");
const experience = section("experience");
const projects = section("projects");
const writing = section("writing");

// Dev mode is client-only (sessionStorage): show the joke projects after mount, so hydration matches.
const { isDevMode } = useDevMode();
const mounted = ref(false);
onMounted(() => (mounted.value = true));
const showJokes = computed(() => mounted.value && isDevMode.value);
</script>

<style scoped>
.sec {
  scroll-margin-top: 64px;
  padding-bottom: 64px;
}
.sec:last-child {
  padding-bottom: 0;
}
.para + .para {
  margin-top: 12px;
}
.job + .job {
  margin-top: 28px;
}

.proj li span {
  display: block;
}
.proj li + li {
  margin-top: 14px;
}

.more {
  margin-top: 20px;
}
.more summary {
  width: max-content;
  cursor: pointer;
  color: var(--mute);
  list-style: none;
  transition: color 0.2s;
}
.more summary::-webkit-details-marker {
  display: none;
}
.more summary::after {
  content: " +";
}
.more[open] summary::after {
  content: " −";
}
.more summary:hover,
.more[open] summary {
  color: var(--ink);
}
.more summary:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: 2px;
}
.more .proj {
  margin-top: 16px;
}

.jokes {
  margin-top: 20px;
}

.posts li {
  display: flex;
  justify-content: space-between;
  gap: 16px;
}
.posts li + li {
  margin-top: 8px;
}
</style>
