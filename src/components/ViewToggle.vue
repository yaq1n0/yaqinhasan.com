<template>
  <!-- Who is reading: the agent view shows the files agents receive (AgentView.vue). Kept in localStorage (useView). -->
  <div class="view" role="group" aria-label="Who is reading">
    <button type="button" :aria-pressed="view === 'human'" @click="view = 'human'">human</button>
    <span aria-hidden="true">/</span>
    <button type="button" :aria-pressed="view === 'agent'" @click="view = 'agent'">agent</button>
  </div>
</template>

<script setup lang="ts">
import { useView } from "@/composables/useView";

const { view } = useView();
</script>

<style scoped>
/* Who is reading: a quiet label under the role, the first thing a reader (or an agent) meets */
.view {
  margin-top: 10px;
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--mute);
  font: 12px/1.5 var(--font-mono);
}
.view button {
  all: unset;
  cursor: pointer;
  padding: 2px 0;
  color: var(--mute);
  transition: color 0.2s;
}
.view button:hover {
  color: var(--ink);
}
.view button[aria-pressed="true"] {
  color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-color: var(--accent);
}
.view button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: 3px;
}
</style>
