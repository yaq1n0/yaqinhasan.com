<template>
  <div class="home">
    <!-- Dev mode only: a joke, marked as one, centred over the hero -->
    <aside v-if="joke" class="joke-card" aria-labelledby="joke-tag">
      <p id="joke-tag" class="joke-tag"><icon-jester class="jester" />{{ jokeCopy.tag }}</p>
      <p class="joke-line">{{ joke }}</p>
      <p class="joke-rim" aria-hidden="true">{{ jokeCopy.rimshot }}</p>
    </aside>

    <!-- The hero: a status while looking, About and the lede, then the product engineering loop -->
    <div class="hero">
      <p v-if="home.looking" class="status" role="status"><span class="spin" aria-hidden="true"></span>{{ home.looking }}</p>
      <section :id="about.id" class="sec" :aria-label="about.label">
        <p v-for="(para, i) in home.about" :key="i" class="para">{{ para }}</p>
        <p v-if="home.lede" class="lede">{{ home.lede }}</p>
        <work-cycle />
      </section>
    </div>

    <section :id="experience.id" class="sec">
      <h2 class="page-h2">
        <span>{{ experience.label }}</span
        ><router-link :to="dirRoute(experience.dir)" class="page-path">{{ displayPath(experience.dir) }}</router-link>
      </h2>
      <experience-list :items="home.experience" />
    </section>

    <section :id="projects.id" class="sec">
      <h2 class="page-h2">
        <span>{{ projects.label }}</span
        ><router-link :to="dirRoute(projects.dir)" class="page-path">{{ displayPath(projects.dir) }}</router-link>
      </h2>
      <!-- Dev mode only: the joke projects first (they link to GitHub; they have no page) -->
      <project-list v-if="showJokes" :items="home.projects.joke" joke class="jokes" />
      <project-list :items="home.projects.featured" />
      <p v-if="home.projects.more.length" class="more">
        <router-link :to="dirRoute(projects.dir)"
          >+{{ home.projects.more.length }} more in <span class="page-path">{{ displayPath(dirRoute(projects.dir)) }}</span> →</router-link
        >
      </p>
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
import { computed } from "vue";
import { useHead } from "@unhead/vue";
import { useDevMode } from "@/composables/useDevMode";
import { personJsonLd, type HomeModel } from "@/site/models";
import { dirRoute, displayPath, sections, type SectionId } from "@/site/paths";
import ExperienceList from "@/components/lists/ExperienceList.vue";
import ProjectList from "@/components/lists/ProjectList.vue";
import PostList from "@/components/lists/PostList.vue";
import WorkCycle from "@/components/WorkCycle.vue";
import IconJester from "@/components/icons/IconJester.vue";
import { jokeCopy, randomJoke } from "@/data/jokes";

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

// Dev mode's joke and joke projects: shown after mount only (useDevMode), so hydration matches.
const { shown: showJokes } = useDevMode();
const picked = randomJoke();
const joke = computed(() => (showJokes.value ? picked : null));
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

/* Dev mode's joke: a card in the joke colour, centred like the hero below it */
.joke-card {
  max-width: 460px;
  margin: 0 auto 44px;
  padding: 14px 22px 12px;
  border: 1px dashed color-mix(in srgb, var(--joke) 55%, transparent);
  border-radius: 12px;
  background: var(--surface);
  text-align: center;
}
.joke-tag {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--joke);
  font: 500 11.5px/1.5 var(--font-mono);
  letter-spacing: 0.02em;
}
.jester {
  width: 17px;
  height: 17px;
  flex: none;
}
.joke-line {
  margin-top: 6px;
  font-size: 15px;
  text-wrap: balance;
}
.joke-rim {
  margin-top: 4px;
  color: var(--joke);
  font: italic 11.5px/1.5 var(--font-mono);
}
.jokes {
  margin-bottom: 14px;
}
@media print {
  .joke-card,
  .jokes {
    display: none;
  }
}
</style>
