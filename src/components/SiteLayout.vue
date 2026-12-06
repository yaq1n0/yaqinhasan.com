<template>
  <!-- TUI mode (composables/terminal/tui.ts): off is the site as is; split puts the terminal in the sidebar's
       place, with a divider, beside the page; full gives the terminal the viewport. The router alone decides
       the page. The terminal is mounted on first open (client only), then kept, so its output and history
       survive mode changes and navigation (its cwd follows the page); with TUI mode off the prerendered HTML is all there is. -->
  <div class="site" v-bind="tuiAttrs">
    <template v-if="terminalMounted">
      <section id="terminal" class="tpane" aria-label="Terminal">
        <dev-terminal ref="terminal" />
        <pane-divider class="divider" />
      </section>
      <!-- Small screens: a page opened from the terminal replaces it; this brings the terminal back -->
      <button type="button" class="back" @click="send('back')"><icon-terminal />Back to terminal</button>
    </template>

    <site-sidebar ref="sidebar" :terminal-open="mode !== 'off'" @toggle-terminal="send('toggle')" />

    <main id="main" ref="main" class="main" :class="{ agentmain: agentShown, inner: !isHome }">
      <!-- The sidebar holds the home page's h1 (the name); while TUI mode hides it, this stands in for screen readers -->
      <h1 v-if="terminalMounted && isHome" class="tui-h1">{{ home.name }}</h1>
      <p v-if="joke" class="joke">{{ joke }}</p>
      <!-- The agent view swaps the page for its file; the page stays mounted underneath, so switching back keeps it as it was. -->
      <agent-view v-if="agentShown && agentNode" :node="agentNode" />
      <div v-show="!agentShown">
        <slot />
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import AgentView from "@/components/AgentView.vue";
import DevTerminal from "@/components/DevTerminal.vue";
import PaneDivider from "@/components/PaneDivider.vue";
import SiteSidebar from "@/components/SiteSidebar.vue";
import IconTerminal from "@/components/icons/IconTerminal.vue";
import { useTui } from "@/composables/terminal/useTui";
import { useDevMode } from "@/composables/UseDevMode";
import { hasAgentView, useView } from "@/composables/useView";
import { UseJokes } from "@/composables/UseJokes";
import { homeModel } from "@/site/models";
import { routes } from "@/site/paths";

const home = homeModel();

// Human or agent view. The stored choice is applied after mount, so hydration matches the prerendered
// (human) HTML. A folder page shows its listing; pages without a file or folder (404) stay human.
const { view, agentNode, restore } = useView();
const agentShown = computed(() => view.value === "agent" && hasAgentView(agentNode.value));
onMounted(restore);
const route = useRoute();
const isHome = computed(() => route.path === routes.home);

// --- TUI mode -------------------------------------------------------------------------------

const { mode, send, paneWidth, narrow } = useTui();
const terminalMounted = ref(false);
const terminal = ref<InstanceType<typeof DevTerminal>>();
const sidebar = ref<InstanceType<typeof SiteSidebar>>();
const main = ref<HTMLElement>();

// The mode's class and the pane width; nothing at all while off, so the hydrated page matches the prerendered HTML.
const tuiAttrs = computed(() => (mode.value === "off" ? {} : { class: `tui-${mode.value}`, style: { "--tw": `${paneWidth.value}px` } }));

const focusPage = () => {
  main.value?.setAttribute("tabindex", "-1");
  main.value?.focus({ preventScroll: true });
};

// Full screen hides the page, which loses the window's scroll; it is put back on leaving full screen,
// unless the route changed meanwhile (the router then sets the scroll).
let saved: { path: string; y: number } | null = null;

// Focus follows the mode: into the terminal when it shows, back to the sidebar's terminal icon when
// it closes, and to the page when a small screen swaps the terminal for it.
watch(mode, async (next, prev) => {
  if (next !== "off") terminalMounted.value = true;
  if (next === "full" && prev !== "full") saved = { path: route.fullPath, y: window.scrollY };
  await nextTick();
  if (prev === "full" && next !== "full") {
    if (saved?.path === route.fullPath) window.scrollTo({ top: saved.y, behavior: "instant" });
    saved = null;
  }
  if (next === "off") return prev !== "off" && sidebar.value?.focusTerminalIcon();
  if (next === "split" && narrow.value) return focusPage();
  if (!document.getElementById("terminal")?.contains(document.activeElement)) terminal.value?.focus();
});

// Narrowing the window in split hides the terminal pane; focus inside it moves to the page. The browser
// may already have dropped that focus to <body> (the hidden pane) before this runs, so that counts too.
watch(narrow, (isNarrow) => {
  const active = document.activeElement;
  const lost = !active || active === document.body || document.getElementById("terminal")?.contains(active);
  if (isNarrow && mode.value === "split" && lost) focusPage();
});

// The Esc ladder: full screen → split → off, from anywhere on the page while the terminal is open.
const onKey = (e: KeyboardEvent) => {
  if (e.key !== "Escape" || e.isComposing || e.defaultPrevented || mode.value === "off") return;
  e.preventDefault();
  send("escape");
};
onMounted(() => document.addEventListener("keydown", onKey));
onBeforeUnmount(() => document.removeEventListener("keydown", onKey));

// Dev mode lives in sessionStorage, so it's known only on the client: show its joke after mount,
// so the hydrated page matches the prerendered HTML.
const { isDevMode } = useDevMode();
const { randomJoke } = UseJokes();
const mounted = ref(false);
onMounted(() => (mounted.value = true));
const joke = computed(() => (mounted.value && isDevMode.value ? randomJoke : null));
</script>

<style scoped>
/* Option 5 from .plan/design.html: a pinned 220px sidebar beside a 620px reading column;
   below 900px the sidebar becomes the header (home: in full; other pages: compact), its nav a sticky top row. */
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

/* One column: the header and the page share one centred column, as wide as the page's text */
@media (max-width: 900px) {
  .site {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
    max-width: calc(620px + 2 * max(5vw, 24px));
  }
  .main {
    padding-top: 40px;
    /* After the sidebar's nav, which takes order 1 to sit below its icons (SiteSidebar.vue) */
    order: 1;
  }
}
/* Below the compact header (SiteSidebar.vue): the page starts near the top. Screen only: print has no header. */
@media screen and (max-width: 900px) {
  .main.inner {
    padding-top: 28px;
  }
}

/* --- TUI mode. Screen only: print shows the page as when off. --------------------------------- */
.tpane,
.divider,
.back,
.tui-h1 {
  display: none;
}

@media screen {
  /* Split, wide screens: terminal pane | divider | the page. The pane and divider stay put (fixed, the
     viewport's height, so scrolling something in the pane into view never scrolls the page) while the page
     scrolls the window as usual in the second column; the reading column keeps its width, centred in what's
     left. --tw is the pane's width (PaneDivider.vue), already clamped to 60vw. */
  @media (min-width: 901px) {
    .site.tui-split {
      max-width: none;
      margin: 0;
      padding: 0;
      grid-template-columns: var(--tw) minmax(0, 1fr);
      gap: 0;
    }
    /* .side is the sidebar's root (SiteSidebar.vue) */
    .tui-split .side {
      display: none;
    }
    .tui-split .tpane {
      display: block;
      position: fixed;
      top: 0;
      left: 0;
      width: var(--tw);
      height: 100vh;
      height: 100dvh;
    }
    /* On the pane's right edge (PaneDivider.vue places it) */
    .tui-split .divider {
      display: block;
    }
    .tui-split .tui-h1 {
      display: block;
    }
    .tui-split .main {
      grid-column: 2;
      justify-self: center;
      width: min(620px, calc(100% - 2 * clamp(24px, 4vw, 64px)));
    }
    .tui-split .main.agentmain {
      width: min(680px, calc(100% - 2 * clamp(24px, 4vw, 64px)));
    }
  }

  /* The page takes focus (programmatically) when a small screen swaps the terminal for it */
  .main:focus {
    outline: none;
  }

  /* Full: the terminal is the viewport (also how it shows on narrow screens) */
  .tui-full .tpane {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 20;
  }
  .tui-full .side,
  .tui-full .main {
    display: none;
  }
  .tui-full .tui-h1 {
    display: block;
  }
  /* Visually hidden, read by screen readers */
  .tui-h1 {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* Split, narrow screens: the page as usual, with a way back to the terminal */
  @media (max-width: 900px) {
    .tui-split .back {
      position: fixed;
      right: max(16px, env(safe-area-inset-right));
      bottom: max(16px, env(safe-area-inset-bottom));
      z-index: 20;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 9px 14px;
      border: 1px solid var(--rule);
      border-radius: 8px;
      background: var(--surface);
      color: var(--ink);
      font: 13px/1.2 var(--font-mono);
      box-shadow: 0 4px 16px color-mix(in srgb, var(--ink) 12%, transparent);
    }
    .back :deep(svg) {
      width: 16px;
      height: 14px;
    }
    /* Room below the page, so the button never covers its end */
    .tui-split .main {
      padding-bottom: 160px;
    }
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
  .tpane,
  .divider,
  .back,
  .joke {
    display: none !important;
  }
}
</style>
