<template>
  <!-- Roles and education as home's Experience section lists them (/experience lists them as ExperienceOverview) -->
  <div>
    <div v-for="item in items" :key="item.href" class="job">
      <div class="page-row">
        <h3 class="page-h3">
          <router-link :to="item.href">{{ item.company }}</router-link
          ><experience-meta :role="item.role" :product="item.product" />
        </h3>
        <span class="page-when">{{ nowOr(item.period) }}</span>
      </div>
      <p v-if="item.summary" class="page-desc">{{ item.summary }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import ExperienceMeta from "./ExperienceMeta.vue";
import { useNowOr } from "@/composables/useNowOr";
import type { HomeExperienceItem } from "@/site/models";

/** Home's entries, under its section h2s */
defineProps<{ items: HomeExperienceItem[] }>();

const nowOr = useNowOr();
</script>

<style scoped>
.job + .job {
  margin-top: 28px;
}
</style>
