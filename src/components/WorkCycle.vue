<template>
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
</template>

<script setup lang="ts">
import { homeCopy } from "@/data/copy/home";

const cycle = homeCopy.cycle;
</script>

<style scoped>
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
</style>
