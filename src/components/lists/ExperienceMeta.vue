<template>
  <!-- After the company in a heading: | role | product, each kept on one line; phones put them under the company.
       The space after each bar (.exp-gap, zero width) is where a long heading wraps, leaving the bar at the line's
       end, and keeps the words apart in the heading's accessible name (the bars are aria-hidden). -->
  <span class="exp-meta">
    <span v-for="seg in segments" :key="seg" class="exp-seg"
      ><span class="exp-sep" aria-hidden="true">|</span><span class="exp-gap">{{ " " }}</span
      ><span class="exp-sub">{{ seg }}</span></span
    >
  </span>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{ role?: string; product?: string }>();
const segments = computed(() => [props.role, props.product].filter((s): s is string => !!s));
</script>
