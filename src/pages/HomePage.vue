<template>
  <div class="home">
    <section :id="about.id" class="sec">
      <h2 class="page-h2">{{ about.label }}</h2>
      <p v-for="(para, i) in home.about" :key="i" class="para">{{ para }}</p>
    </section>

    <section :id="experience.id" class="sec">
      <h2 class="page-h2">
        <span>{{ experience.label }}</span
        ><router-link :to="dirRoute(experience.dir)" class="page-path">{{ displayPath(experience.dir) }}</router-link>
      </h2>
      <experience-list :items="home.experience" :level="3" />
    </section>

    <section :id="projects.id" class="sec">
      <h2 class="page-h2">
        <span>{{ projects.label }}</span
        ><router-link :to="dirRoute(projects.dir)" class="page-path">{{ displayPath(projects.dir) }}</router-link>
      </h2>
      <project-list :items="home.projects.featured" />
      <details v-if="home.projects.more.length" class="more">
        <summary>More projects</summary>
        <project-list :items="home.projects.more" />
      </details>
      <!-- Dev mode only: the joke projects, linked to GitHub (they have no page) -->
      <project-list v-if="showJokes" :items="home.projects.joke" class="jokes" />
    </section>

    <section :id="writing.id" class="sec">
      <h2 class="page-h2">
        <span>{{ writing.label }}</span
        ><router-link :to="dirRoute(writing.dir)" class="page-path">{{ displayPath(writing.dir) }}</router-link>
      </h2>
      <post-list :items="home.posts" />
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useHead } from "@unhead/vue";
import { useDevMode } from "@/composables/UseDevMode";
import { personJsonLd, type HomeModel } from "@/site/models";
import { dirRoute, displayPath, sections, type SectionId } from "@/site/paths";
import ExperienceList from "@/components/lists/ExperienceList.vue";
import ProjectList from "@/components/lists/ProjectList.vue";
import PostList from "@/components/lists/PostList.vue";

/** The router passes the home model (siteTree: /llms.txt) and its file's path */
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
</style>
