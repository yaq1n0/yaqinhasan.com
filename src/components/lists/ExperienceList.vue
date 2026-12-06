<template>
  <!-- Roles and education as home's Experience section lists them; a folder page adds each role's full CV bullets -->
  <div>
    <div v-for="item in items" :key="item.href" class="job">
      <div class="page-row">
        <component :is="`h${level}`" class="page-h3">
          <router-link :to="item.href">{{ item.company }}</router-link
          ><experience-meta :role="item.role" :product="item.product" />
        </component>
        <span class="page-when">{{ nowOr(item.period) }}</span>
      </div>
      <p v-if="item.summary" class="page-desc">{{ item.summary }}</p>
      <ul v-if="item.bullets?.length" class="page-bullets bullets">
        <li v-for="(bullet, i) in item.bullets" :key="i">{{ bullet }}</li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import ExperienceMeta from "@/components/lists/ExperienceMeta.vue";
import { useNowOr } from "@/composables/useNowOr";
import type { HomeExperienceItem } from "@/site/models";

/** `level`: the entries' heading level under the page's headings (home: 3, under its section h2s; a folder page: 2) */
defineProps<{ items: (HomeExperienceItem & { bullets?: string[] })[]; level: 2 | 3 }>();

const nowOr = useNowOr();
</script>

<style scoped>
.job + .job {
  margin-top: 28px;
}
.bullets {
  margin-top: 12px;
}
</style>
