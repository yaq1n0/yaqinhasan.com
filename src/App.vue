<template>
  <div :class="{ 'print-mode-app': onCVPage }">
    <nav-bar v-if="!onCVPage" />
    <main>
      <router-view />
    </main>
  </div>
</template>

<script setup lang="ts">
import NavBar from "./components/NavBar.vue";
import { useTheme } from "@/theme/useTheme";
import { computed } from "vue";
import { useRoute } from "vue-router";

// Apply the stored theme (migrating old values) on app startup
useTheme();

// Check if we're on the /cv route, and hide the navbar if so, since we're only going there is we want to see just the CV.
const route = useRoute();
const onCVPage = computed(() => route.path === "/cv");
</script>
