<template>
  <!-- The aside keeps the sidebar's grid column; .pin holds it in place (fixed, so nothing that scrolls an element
       into view can scroll the page by way of the sidebar). Below 900px its children join the page's single column as
       the header: in full on home; elsewhere one row (the name, the view toggle) over the sticky nav. -->
  <aside class="side" :class="{ inner: !isHome }">
    <div class="pin rv">
      <div class="who">
        <component :is="isHome ? 'h1' : 'p'" class="name">
          <button
            ref="terminalIcon"
            type="button"
            class="ticon"
            :aria-expanded="terminalOpen"
            aria-controls="terminal"
            :aria-label="terminalOpen ? 'Close terminal' : 'Open terminal'"
            :title="terminalOpen ? 'Close terminal' : 'Open terminal'"
            @click="emit('toggle-terminal')"
          >
            <icon-terminal />
          </button>
          <router-link :to="routes.home" class="home">{{ home.name }}</router-link>
        </component>
        <p class="role">{{ home.role }} · {{ home.address.city }}</p>
        <view-toggle />
      </div>

      <p class="blurb">{{ home.blurb }}</p>
      <p v-if="home.tagline" class="tagline">{{ home.tagline }}</p>

      <!-- Pages, not sections of home; CV carries its PDF download like a letter after the word -->
      <nav v-if="view === 'human'" class="toc" aria-label="Site">
        <template v-for="link in nav" :key="link.href">
          <span v-if="link.href === routes.cv" class="cv">
            <router-link :to="link.href" :class="{ on: navOn(link.href, route.path) }" :aria-current="navOn(link.href, route.path) ? 'page' : undefined">{{
              link.label
            }}</router-link>
            <a :href="files.cvPdf" class="dl" download aria-label="Download CV as PDF" title="Download PDF"><icon-download /></a>
          </span>
          <router-link v-else :to="link.href" :class="{ on: navOn(link.href, route.path) }" :aria-current="navOn(link.href, route.path) ? 'page' : undefined">{{
            link.label
          }}</router-link>
        </template>
      </nav>

      <!-- Agent view: the site's files in tree order, in the nav's place (laid out by .toc, below) -->
      <sidebar-file-tree v-else v-model:toggled="toggled" />

      <!-- Last, as wide screens show it (so the tab order matches); phones show it above the nav (order, below), on home only -->
      <div class="icons">
        <a v-for="icon in icons" :key="icon.network" :href="icon.url" :aria-label="icon.network" :title="icon.network"><component :is="icon.component" /></a>
        <!-- The theme wheel's trigger, last in the row; it opens the wheel as a popover (teleported to body) -->
        <theme-wheel />
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref, watch, type Component } from "vue";
import { useRoute } from "vue-router";
import IconTerminal from "@/components/icons/IconTerminal.vue";
import IconDownload from "@/components/icons/IconDownload.vue";
import IconGitHub from "@/components/icons/IconGitHub.vue";
import IconLinkedIn from "@/components/icons/IconLinkedIn.vue";
import SidebarFileTree from "@/components/SidebarFileTree.vue";
import ThemeWheel from "@/components/ThemeWheel.vue";
import ViewToggle from "@/components/ViewToggle.vue";
import { useView } from "@/composables/useView";
import { homeModel } from "@/site/models";
import { files, nav, navOn, routes } from "@/site/paths";

defineProps<{ terminalOpen: boolean }>();
const emit = defineEmits<{ "toggle-terminal": [] }>();

const home = homeModel();
const route = useRoute();
const isHome = computed(() => route.path === routes.home);

/** Profile icons, in display order; each links to the profile's URL from profile.ts */
const iconFor: Record<string, Component> = { GitHub: IconGitHub, LinkedIn: IconLinkedIn };
const icons = Object.entries(iconFor).flatMap(([network, component]) => {
  const profile = home.profiles.find((p) => p.network === network);
  return profile ? [{ network, url: profile.url, component }] : [];
});

const { view, agentNode } = useView();

/** The agent view's folders opened or closed by hand (SidebarFileTree.vue). Held here, so switching to the human
    view and back keeps them; a new page starts afresh. */
const toggled = ref(new Set<string>());
watch(agentNode, () => (toggled.value = new Set()));

// The layout returns focus here when the terminal closes.
const terminalIcon = ref<HTMLButtonElement>();
defineExpose({ focusTerminalIcon: () => terminalIcon.value?.focus() });
</script>

<style scoped>
.pin {
  padding: 96px 0 24px;
  display: flex;
  flex-direction: column;
}
/* Pinned 48px from the top, in the aside's column (left: auto keeps the aside's own position).
   overflow-y: auto clips the x axis too, so a 12px gutter each side (margin pulls it back into the column)
   keeps what hangs past the column's edge visible: the terminal icon's hover square, focus rings. */
@media (min-width: 901px) {
  .pin {
    position: fixed;
    top: 48px;
    width: calc(220px + 24px);
    margin-left: -12px;
    padding-inline: 12px;
    height: calc(100vh - 48px);
    /* Short windows (or zoom): the sidebar scrolls on its own, so nothing below the fold is lost */
    overflow-y: auto;
  }
}

.name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14.5px;
  font-weight: 500;
}
.home {
  text-decoration: none;
}
.role,
.tagline {
  color: var(--mute);
}
.blurb {
  margin-top: 16px;
}
.tagline {
  margin-top: 8px;
}

/* Terminal icon with a blinking cursor */
.ticon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  margin: -6px 0 -6px -6px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--accent);
  border-radius: 6px;
  transition:
    color 0.2s,
    background 0.2s;
}
.ticon :deep(svg) {
  width: 18px;
  height: 15px;
}
.ticon:hover,
.ticon[aria-expanded="true"] {
  color: var(--ink);
  background: color-mix(in srgb, var(--ink) 6%, transparent);
}
@keyframes blink {
  50% {
    opacity: 0;
  }
}
.ticon :deep(.cur) {
  animation: blink 1.1s steps(1) infinite;
}
@media (prefers-reduced-motion: reduce) {
  .ticon :deep(.cur) {
    animation: none;
  }
}

/* The nav, either view's (SidebarFileTree.vue's root is a .toc too) */
.toc {
  margin-top: 32px;
  display: flex;
  flex-direction: column;
}
.toc a {
  padding: 3px 0;
  color: var(--mute);
  text-decoration: none;
  display: flex;
  align-items: center;
  width: max-content;
  transition: color 0.2s;
}
/* Hover only where there's a pointer, so a tapped link doesn't look active on phones */
@media (hover: hover) {
  .toc a:hover {
    color: var(--ink);
  }
}
.toc a.on {
  color: var(--accent);
  font-weight: 500;
}

/* The download glyph as a letter after "CV": exactly cap height (10.75px at 14.5px Inter), its bar on the text baseline
   (flex baseline alignment puts the box bottom there; the round cap reaches the box edge), a stroke as heavy as the
   letters' stems, a word space and a bit after. No box; hover is colour only. */
.cv {
  display: flex;
  align-items: baseline;
  gap: 7px;
}
/* A .toc link otherwise (colour, hover) */
.toc .cv .dl {
  width: 10.75px;
  height: 10.75px;
  justify-content: center;
  flex: none;
  position: relative;
  top: 0.5px;
}
.toc .cv .dl :deep(svg) {
  width: 10.75px;
  height: 10.75px;
  display: block;
}
.toc .cv .dl:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
  border-radius: 3px;
}

/* Profile icons (and the theme wheel's trigger) */
.icons {
  margin-top: 20px;
  display: flex;
  gap: 6px;
}
.icons a {
  display: inline-flex;
  width: 32px;
  height: 32px;
  align-items: center;
  justify-content: center;
  margin-left: -7px;
  margin-right: 7px;
  color: var(--mute);
  border-radius: 6px;
  transition: color 0.2s;
}
.icons a:hover {
  color: var(--ink);
}
.icons a :deep(svg) {
  width: 17px;
  height: 17px;
}

/* One purposeful motion: the sidebar rises in on first load */
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
.rv > * {
  animation: rise 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) both;
}
.rv > :nth-child(2) {
  animation-delay: 0.06s;
}
.rv > :nth-child(3) {
  animation-delay: 0.12s;
}
.rv > :nth-child(4) {
  animation-delay: 0.18s;
}
.rv > :nth-child(5) {
  animation-delay: 0.24s;
}
.rv > :nth-child(6) {
  animation-delay: 0.3s;
}
.rv > :nth-child(n + 7) {
  animation-delay: 0.36s;
}
@media (prefers-reduced-motion: reduce) {
  .rv > * {
    animation: none;
  }
}

/* Below 900px the sidebar is the page header: its children join the page's single column, so the nav can
   stick to the top of the viewport for the whole page as a row of links, bleeding to the viewport's edges. */
@media (max-width: 900px) {
  .side,
  .pin {
    display: contents;
  }
  .who {
    padding-top: 32px;
  }
  /* The icons come last in the DOM (wide screens' order, and tab order); here they sit above the nav. Order 1
     moves the nav, and the page after it (SiteLayout.vue gives .main order 1 too), below them. */
  .toc {
    order: 1;
    position: sticky;
    top: 0;
    z-index: 5;
    flex-direction: row;
    /* 18px, tightening below ~370px so all five links (about 244px of text) fit the column down to 320px */
    gap: clamp(6px, calc((100vw - 296px) / 4), 18px);
    overflow-x: auto;
    scrollbar-width: none;
    /* !important: over .toc.files and the column's own margins, as on home */
    margin: 16px calc(50% - 50vw) 0 !important;
    padding: 10px calc(50vw - 50%);
    background: color-mix(in srgb, var(--bg) 90%, transparent);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    border-bottom: 1px solid color-mix(in srgb, var(--accent) 35%, var(--rule));
  }
  .toc a {
    flex: none;
  }
  .icons {
    margin-top: 16px;
  }
}

/* Below 900px on every page but home: one row (the name with the terminal icon, then the view toggle), then the
   same sticky nav as home, so Home is always one tap away. The role, blurb, tagline and icons are home's. */
@media screen and (max-width: 900px) {
  .inner .who {
    padding-top: 20px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 4px 16px;
  }
  .inner .role,
  .inner .blurb,
  .inner .tagline,
  .inner .icons {
    display: none;
  }
  /* ViewToggle.vue's root */
  .inner .view {
    margin-top: 0;
  }
  .inner .toc {
    margin-top: 12px !important;
  }
}

@media print {
  .side {
    display: none !important;
  }
}
</style>
