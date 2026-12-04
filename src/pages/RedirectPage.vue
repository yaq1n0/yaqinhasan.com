<template>
  <!-- Shown only until the redirect runs (or without JavaScript, until the meta refresh does) -->
  <p>
    <a :href="to">{{ label }}</a>
  </p>
</template>

<script setup lang="ts">
import { onMounted } from "vue";
import { useRouter } from "vue-router";
import { useHead } from "@unhead/vue";

/** A folder URL (/projects) that redirects to its home section (/#projects); see router.ts */
const props = defineProps<{ to: string; label: string }>();

useHead({
  title: props.label,
  meta: [{ "http-equiv": "refresh", content: `0; url=${props.to}` }]
});

const router = useRouter();
onMounted(() => router.replace(props.to));
</script>
