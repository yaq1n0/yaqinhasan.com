<template>
  <div class="home">
    <!-- The hero: a status while looking, About and the lede, then the product engineering loop -->
    <div class="hero">
      <p v-if="home.looking" class="status" role="status"><span class="spin" aria-hidden="true"></span>{{ home.looking }}</p>
      <section :id="about.id" class="sec" :aria-label="about.label">
        <p v-for="(para, i) in home.about" :key="i" class="para">{{ para }}</p>
        <p v-if="home.lede" class="lede">{{ home.lede }}</p>
        <figure class="cycle" :aria-label="cycle.label">
          <ol>
            <template v-for="(step, i) in cycle.steps" :key="step">
              <li v-if="i" class="ar" aria-hidden="true"></li>
              <li>{{ step }}</li>
            </template>
          </ol>
          <div class="loop" aria-hidden="true">
            <span>{{ cycle.loop }}</span>
          </div>
        </figure>
      </section>
    </div>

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
      <p v-if="home.projects.more.length" class="more">
        <router-link :to="dirRoute(projects.dir)"
          >+{{ home.projects.more.length }} more in <span class="page-path">{{ displayPath(dirRoute(projects.dir)) }}</span> →</router-link
        >
      </p>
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
import { useDevMode } from "@/composables/useDevMode";
import { personJsonLd, type HomeModel } from "@/site/models";
import { dirRoute, displayPath, sections, type SectionId } from "@/site/paths";
import ExperienceList from "@/components/lists/ExperienceList.vue";
import ProjectList from "@/components/lists/ProjectList.vue";
import PostList from "@/components/lists/PostList.vue";
import { homeCopy } from "@/data/copy/home";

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
const cycle = homeCopy.cycle;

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

/* The hero: centred, About's first line a little larger, the lede quieter under it */
.hero {
  text-align: center;
  padding-bottom: 72px;
}
.hero .para:first-of-type {
  font-size: 17px;
  font-weight: 500;
}
.lede {
  max-width: 500px;
  margin: 10px auto 0;
  color: var(--mute);
}

/* Searching for a role: a temporary status, set above the page, not part of it */
.status {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 40px;
  padding: 4px 12px 4px 10px;
  border: 1px solid color-mix(in srgb, var(--accent) 45%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--accent) 9%, transparent);
  font: 12px/1.5 var(--font-mono);
  color: var(--ink);
}
.spin {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 1.5px solid color-mix(in srgb, var(--mute) 30%, transparent);
  border-top-color: var(--accent);
  animation: spin 1.1s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .spin {
    animation-duration: 4s;
  }
}

/* The product engineering loop: steps joined by arrows, and the way back from the last to the first */
.cycle {
  --c: color-mix(in srgb, var(--accent) 60%, transparent);
  margin: 28px auto 0;
  max-width: 480px;
  text-align: left;
  font: 12px/1.5 var(--font-mono);
  color: var(--ink);
}
.cycle ol {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  align-items: center;
}
.cycle li {
  flex: none;
}
.cycle li:not(.ar) {
  color: var(--accent);
}
.cycle .ar {
  flex: 1;
  min-width: 14px;
  height: 1px;
  margin: 0 8px;
  background: var(--c);
  position: relative;
}
.cycle .ar::after {
  content: "";
  position: absolute;
  right: -1px;
  top: -3px;
  border: 3.5px solid transparent;
  border-right: 0;
  border-left: 5px solid var(--c);
}
.cycle .loop {
  position: relative;
  height: 14px;
  margin: 4px 3.5ch 0 4ch;
  border: 1px solid var(--c);
  border-top: 0;
  border-radius: 0 0 8px 8px;
}
.cycle .loop::before {
  content: "";
  position: absolute;
  left: -4.5px;
  top: -4px;
  border: 4px solid transparent;
  border-top: 0;
  border-bottom: 5px solid var(--c);
}
.cycle .loop span {
  position: absolute;
  left: 50%;
  bottom: -9px;
  transform: translateX(-50%);
  padding: 0 8px;
  background: var(--bg);
  color: var(--mute);
}

/* The rest of the projects, on their folder's page */
.more {
  margin-top: 20px;
}
.more a {
  color: var(--accent);
  text-decoration: none;
}
.more .page-path {
  font-size: 12.5px;
}

.jokes {
  margin-top: 20px;
}
</style>
