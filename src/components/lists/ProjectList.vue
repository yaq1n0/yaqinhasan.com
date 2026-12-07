<template>
  <!-- Projects as home lists them: the name (its page, else GitHub) over its one-liner. `joke`: dev mode's joke
       projects, their names in the joke colour after a jester's cap. -->
  <ul class="proj" :class="{ 'is-joke': joke }" :aria-label="joke ? jokeCopy.projects : undefined">
    <li v-for="p in items" :key="p.name">
      <router-link v-if="p.href" :to="p.href"><icon-jester v-if="joke" class="jester" />{{ p.name }}</router-link>
      <a v-else :href="p.url"><icon-jester v-if="joke" class="jester" />{{ p.name }}</a>
      <span class="page-mute">{{ p.description }}</span>
    </li>
  </ul>
</template>

<script setup lang="ts">
import type { HomeProjectItem } from "@/site/models";
import IconJester from "@/components/icons/IconJester.vue";
import { jokeCopy } from "@/data/jokes";

defineProps<{ items: HomeProjectItem[]; joke?: boolean }>();
</script>

<style scoped>
.proj li span {
  display: block;
}
.proj li + li {
  margin-top: 14px;
}

.is-joke a {
  color: var(--joke);
  font-weight: 500;
  text-decoration-color: color-mix(in srgb, var(--joke) 50%, transparent);
}
.is-joke a:hover {
  text-decoration-color: var(--joke);
}
.jester {
  display: inline-block;
  width: 15px;
  height: 15px;
  margin-right: 6px;
  vertical-align: -2px;
}
</style>
