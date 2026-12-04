<template>
  <div class="site">
    <!-- The terminal drops down across the top of the page; Esc and `exit` close it. Mounted on first
         open (client only), then kept, so its output, history and cwd survive closing. -->
    <div class="tdrop" :class="{ open: terminalOpen }" @keydown.esc="closeTerminal">
      <dev-terminal v-if="terminalMounted" v-show="terminalOpen" id="terminal" ref="terminal" @close="closeTerminal" />
    </div>

    <site-sidebar ref="sidebar" :terminal-open="terminalOpen" @toggle-terminal="toggleTerminal" />

    <main id="main" class="main" :class="{ agentmain: agentShown }">
      <p v-if="joke" class="joke">{{ joke }}</p>
      <!-- The agent view swaps the page for its file; the page stays mounted underneath, so switching back keeps it as it was. -->
      <agent-view v-if="agentShown && agentFile" :file="agentFile" />
      <div v-show="!agentShown">
        <slot />
        <footer class="foot">{{ footer }}</footer>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import AgentView from "@/components/AgentView.vue";
import DevTerminal from "@/components/DevTerminal.vue";
import SiteSidebar from "@/components/SiteSidebar.vue";
import { useDevMode } from "@/composables/UseDevMode";
import { clearPicked, useView } from "@/composables/useView";
import { UseJokes } from "@/composables/UseJokes";
import { homeModel } from "@/site/models";

const home = homeModel();
const footer = `${home.name} · ${home.location}`;

// Human or agent view. The stored choice is applied after mount, so hydration matches the prerendered
// (human) HTML. Pages without a file (404, folder redirects) stay human. A file picked from the tree
// without a page of its own (llms.txt) is shown until the next navigation.
const { view, agentFile, restore } = useView();
const agentShown = computed(() => view.value === "agent" && !!agentFile.value?.content);
onMounted(restore);
const route = useRoute();
watch(() => route.path, clearPicked);

const terminalOpen = ref(false);
const terminalMounted = ref(false);
const terminal = ref<InstanceType<typeof DevTerminal>>();
const sidebar = ref<InstanceType<typeof SiteSidebar>>();

// Focus moves into the terminal's input on open and back to the terminal icon on close.
const openTerminal = async () => {
  terminalMounted.value = true;
  terminalOpen.value = true;
  await nextTick();
  terminal.value?.focus();
};

const closeTerminal = () => {
  if (!terminalOpen.value) return;
  terminalOpen.value = false;
  sidebar.value?.focusTerminalIcon();
};

const toggleTerminal = () => (terminalOpen.value ? closeTerminal() : openTerminal());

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

/* The agent view's column is a little wider, for 80-ish mono characters */
.main.agentmain {
  max-width: 680px;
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
