<template>
  <div class="site">
    <!-- The terminal drops down across the top of the page; Esc closes it -->
    <div class="tdrop" :class="{ open: terminalOpen }" @keydown.esc="closeTerminal">
      <div v-if="terminalOpen" id="terminal" class="tdrop-inner">
        <dev-terminal ref="terminal" />
      </div>
    </div>

    <site-sidebar :terminal-open="terminalOpen" @toggle-terminal="toggleTerminal" />

    <main id="main" class="main">
      <p v-if="joke" class="joke">{{ joke }}</p>
      <slot />
      <footer class="foot">{{ footer }}</footer>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";
import DevTerminal from "@/components/DevTerminal.vue";
import SiteSidebar from "@/components/SiteSidebar.vue";
import { useDevMode } from "@/composables/UseDevMode";
import { UseJokes } from "@/composables/UseJokes";
import { homeModel } from "@/site/models";

const home = homeModel();
const footer = `${home.name} · ${home.location}`;

const terminalOpen = ref(false);
const terminal = ref<InstanceType<typeof DevTerminal>>();

const toggleTerminal = async () => {
  terminalOpen.value = !terminalOpen.value;
  if (terminalOpen.value) {
    await nextTick();
    terminal.value?.focus();
  }
};

const closeTerminal = () => {
  terminalOpen.value = false;
};

// Dev mode lives in sessionStorage, so it's known only on the client: show its joke after mount,
// so the hydrated page matches the prerendered HTML.
const { isDevMode } = useDevMode();
const { randomJoke } = UseJokes();
const mounted = ref(false);
onMounted(() => (mounted.value = true));
const joke = computed(() => (mounted.value && isDevMode.value ? randomJoke : null));
</script>

<style scoped>
/* Option 5 from .plan/design.html: a sticky 220px sidebar beside a 620px reading column;
   below 900px the sidebar becomes the header and its index a sticky top row. */
.site {
  max-width: 1080px;
  margin: 0 auto;
  padding: 0 max(5vw, 24px);
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: clamp(48px, 8vw, 112px);
  font-size: 14.5px;
  line-height: 1.65;
}

.main {
  padding: 96px 0 120px;
  max-width: 620px;
}

.joke {
  color: var(--mute);
  margin-bottom: 48px;
}

.foot {
  margin-top: 64px;
  border-top: 1px solid var(--rule);
  padding-top: 16px;
  color: var(--mute);
  font-size: 12.5px;
}

.tdrop {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  z-index: 15;
  background: var(--bg);
  pointer-events: none;
}
.tdrop.open {
  border-bottom: 1px solid var(--rule);
  pointer-events: auto;
}
.tdrop-inner {
  max-width: 1080px;
  margin: 0 auto;
  padding: 0 max(5vw, 24px);
  animation: drop 0.18s ease-out;
}
@keyframes drop {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .tdrop-inner {
    animation: none;
  }
}

@media (max-width: 900px) {
  .site {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
  }
  .main {
    padding-top: 40px;
  }
}

/* Print: the main column alone, full width (render:cv prints /cv; the sidebar hides itself) */
@media print {
  .site {
    display: block;
    max-width: none;
    margin: 0;
    padding: 0;
    font-size: inherit;
    line-height: inherit;
  }
  .main {
    padding: 0;
    max-width: none;
  }
  .tdrop,
  .joke,
  .foot {
    display: none !important;
  }
}
</style>
