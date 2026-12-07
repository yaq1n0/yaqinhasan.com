<template>
  <!-- /experience: each role as home lists it, then an overview of its page (focus, stack, its standout result)
       and a link counting what the page lists; education closes the list the same way -->
  <div>
    <div v-for="item in items" :key="item.href" class="entry">
      <div class="page-row">
        <h2 class="page-h3">
          <router-link :to="item.href">{{ item.company }}</router-link
          ><experience-meta :role="item.role" :product="item.product" />
        </h2>
        <span class="page-when">{{ nowOr(item.period) }}</span>
      </div>
      <p v-if="item.summary" class="page-desc">{{ item.summary }}</p>
      <role-facets :focus="item.focus" :stack="item.stack" />
      <ul v-if="item.headline" class="page-bullets headline">
        <li>{{ item.headline }}</li>
      </ul>
      <p v-if="item.more" class="more">
        <router-link :to="item.href">{{ item.more }} →</router-link>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import ExperienceMeta from "./ExperienceMeta.vue";
import RoleFacets from "./RoleFacets.vue";
import { useNowOr } from "@/composables/useNowOr";
import type { ExperienceFolderItem } from "@/site/models";

defineProps<{ items: ExperienceFolderItem[] }>();

const nowOr = useNowOr();
</script>

<style scoped>
.entry + .entry {
  margin-top: 40px;
}
.headline {
  margin-top: 12px;
}
.more {
  margin-top: 8px;
}
.more a {
  color: var(--accent);
  text-decoration: none;
}
</style>
