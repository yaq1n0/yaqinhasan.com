<template>
  <!-- The aside keeps the sidebar's grid column; .pin holds it in place (fixed, so nothing that scrolls an element
       into view can scroll the page by way of the sidebar). Below 900px it is the page's header: in full on home,
       compact elsewhere (the name, the terminal icon and the view toggle). -->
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
        <p class="role">{{ home.role }}</p>
      </div>

      <p class="blurb">{{ home.blurb }}</p>
      <p v-if="home.looking" class="looking">{{ home.looking }}</p>

      <div class="cvl">
        <router-link :to="routes.cv" class="cvv">CV</router-link>
        <a :href="files.cvPdf" class="dl" download aria-label="Download CV as PDF" title="Download PDF"><icon-download /></a>
      </div>

      <nav v-if="view === 'human'" class="toc" aria-label="Sections">
        <template v-for="s in sections" :key="s.id">
          <a
            v-if="isHome"
            :href="`#${s.id}`"
            :class="{ on: activeId === s.id }"
            :aria-current="activeId === s.id ? 'true' : undefined"
            @click.prevent="spy.go(s.id)"
            >{{ s.label }}</a
          >
          <router-link v-else :to="sectionRoute(s.id)" :class="{ on: activeId === s.id }" :aria-current="activeId === s.id ? 'true' : undefined">{{
            s.label
          }}</router-link>
        </template>
      </nav>

      <!-- Agent view: the site's files in tree order, folders collapsed except the shown file's (or the shown folder) -->
      <nav v-else class="toc files" aria-label="Files">
        <template v-for="entry in fileEntries" :key="entry.path">
          <button
            v-if="entry.kind === 'dir'"
            type="button"
            class="dir"
            :class="{ on: entry.on, sub: entry.depth }"
            :aria-expanded="entry.open"
            :aria-current="entry.on ? 'page' : undefined"
            @click="toggleDir(entry.path)"
          >
            {{ entry.name }}
          </button>
          <router-link
            v-else-if="entry.file.route"
            :to="entry.file.route"
            :class="{ on: entry.on, sub: entry.depth }"
            :aria-current="entry.on ? 'page' : undefined"
            >{{ entry.name }}</router-link
          >
          <a v-else :href="entry.file.path" :class="{ sub: entry.depth }">{{ entry.name }}</a>
        </template>
      </nav>

      <div class="icons">
        <a v-for="icon in icons" :key="icon.network" :href="icon.url" :aria-label="icon.network" :title="icon.network"><component :is="icon.component" /></a>
      </div>

      <!-- Human / agent view: the agent view shows the files agents receive (AgentView.vue). Kept in localStorage. -->
      <div class="view" role="group" aria-label="Who is reading">
        <button type="button" :aria-pressed="view === 'human'" @click="view = 'human'">human</button>
        <span aria-hidden="true">/</span>
        <button type="button" :aria-pressed="view === 'agent'" @click="view = 'agent'">agent</button>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Component } from "vue";
import { useRoute } from "vue-router";
import IconTerminal from "@/components/icons/IconTerminal.vue";
import IconDownload from "@/components/icons/IconDownload.vue";
import IconGitHub from "@/components/icons/IconGitHub.vue";
import IconLinkedIn from "@/components/icons/IconLinkedIn.vue";
import { useScrollSpy } from "@/composables/useScrollSpy";
import { useView } from "@/composables/useView";
import { nodeName } from "@/site/shell";
import { siteTree, type SiteFile, type SiteNode } from "@/site/tree";
import { homeModel } from "@/site/models";
import { files, routes, sectionForRoute, sectionRoute, sections } from "@/site/paths";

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

// --- Agent view: the file tree --------------------------------------------------------------

const tree = siteTree();
/** Folders opened (or closed) by hand; the shown file's folder (or the shown folder) starts open */
const toggled = ref(new Set<string>());
const toggleDir = (path: string) => {
  const next = new Set(toggled.value);
  if (!next.delete(path)) next.add(path);
  toggled.value = next;
};
watch(agentNode, () => (toggled.value = new Set()));

type FileEntry =
  | { kind: "dir"; path: string; name: string; depth: number; open: boolean; on: boolean }
  | { kind: "file"; path: string; name: string; depth: number; on: boolean; file: SiteFile };

/** Whether a node is, or holds, the shown file or folder */
const holds = (node: SiteNode, path: string | undefined): boolean =>
  !!path && (node.path === path || (node.kind === "dir" && node.children.some((c) => holds(c, path))));

/** The tree as a flat list in its own order; only the shown file's folder (and any opened by hand) is expanded */
const fileEntries = computed<FileEntry[]>(() => {
  const shown = agentNode.value?.path;
  const entries = (nodes: SiteNode[], depth: number): FileEntry[] =>
    nodes.flatMap((node): FileEntry[] => {
      if (node.kind === "file") return [{ kind: "file", path: node.path, name: nodeName(node), depth, on: node.path === shown, file: node }];
      const open = holds(node, shown) !== toggled.value.has(node.path);
      return [{ kind: "dir", path: node.path, name: nodeName(node), depth, open, on: node.path === shown }, ...(open ? entries(node.children, depth + 1) : [])];
    });
  return entries(tree.children, 0);
});

// The layout returns focus here when the terminal closes.
const terminalIcon = ref<HTMLButtonElement>();
defineExpose({ focusTerminalIcon: () => terminalIcon.value?.focus() });

// The index follows the scroll on the home page; elsewhere it marks the page's folder.
const spy = useScrollSpy();
const activeId = computed(() => (isHome.value ? spy.active.value : (sectionForRoute(route.path)?.id ?? null)));

const syncSpy = async () => {
  if (!isHome.value) return spy.stop();
  await nextTick();
  spy.start(sections.map((s) => s.id));
};

onMounted(syncSpy);
watch(() => route.path, syncSpy);
onBeforeUnmount(spy.stop);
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
.blurb,
.looking {
  color: var(--mute);
}
.blurb {
  margin-top: 16px;
}
.looking {
  margin-top: 12px;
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
  color: var(--mute);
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

/* CV link and its download icon */
.cvl {
  margin-top: 24px;
  display: flex;
  align-items: center;
  gap: 2px;
}
.cvv {
  color: var(--ink);
  font-weight: 500;
}
.dl {
  display: inline-flex;
  width: 28px;
  height: 28px;
  align-items: center;
  justify-content: center;
  color: var(--mute);
  border-radius: 6px;
  text-decoration: none;
  transition:
    color 0.2s,
    background 0.2s;
}
.dl:hover {
  color: var(--ink);
  background: color-mix(in srgb, var(--ink) 6%, transparent);
}
.dl :deep(svg) {
  width: 15px;
  height: 15px;
}

/* Section index */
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
}
.toc a::before {
  content: "";
  width: 0;
  height: 1px;
  background: currentColor;
  transition:
    width 0.25s,
    margin 0.25s;
}
.toc a.on {
  color: var(--ink);
}
/* Hover only where there's a pointer, so a tapped link doesn't look active on phones */
@media (hover: hover) {
  .toc a:hover {
    color: var(--ink);
  }
}
.toc a.on::before {
  width: 14px;
  margin-right: 10px;
}

/* The agent view's file tree. Rows are tighter than the section index so the largest open folder
   (projects/) fits a 900px-high window; on shorter windows the tree scrolls on its own. */
.toc.files {
  margin-top: 24px;
}
.files {
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: thin;
}
.files a,
.files .dir {
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 17px;
  padding: 0;
}
.files .dir {
  all: unset;
  cursor: pointer;
  line-height: 17px;
  color: var(--mute);
  font-family: var(--font-mono);
  font-size: 13px;
  width: max-content;
  display: flex;
  align-items: center;
}
/* The shown folder (a folder page in the agent view) is marked like the shown file */
.files .dir::before {
  content: "";
  width: 0;
  height: 1px;
  background: currentColor;
}
.files .dir.on {
  color: var(--ink);
}
.files .dir.on::before {
  width: 14px;
  margin-right: 10px;
}
.files .dir:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: 3px;
}
@media (hover: hover) {
  .files .dir:hover {
    color: var(--ink);
  }
}
.files .sub {
  padding-left: 2ch;
}

/* Profile icons */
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
.icons :deep(svg) {
  width: 17px;
  height: 17px;
}

/* Human / agent toggle */
.view {
  margin-top: 28px;
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--mute);
  font-size: 13px;
}
.view button {
  all: unset;
  cursor: pointer;
  padding: 4px 2px;
  color: var(--mute);
  transition: color 0.2s;
}
.view button:hover,
.view button[aria-pressed="true"] {
  color: var(--ink);
}
.view button[aria-pressed="true"] {
  font-weight: 500;
}
.view button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: 3px;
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

/* Below 900px the sidebar is the page header: its children join the page's single column, so the
   index can stick to the top of the viewport for the whole page as a row of links. */
@media (max-width: 900px) {
  .side,
  .pin {
    display: contents;
  }
  .who {
    padding-top: 56px;
  }
  .toc {
    position: sticky;
    top: 0;
    z-index: 5;
    flex-direction: row;
    gap: 18px;
    overflow-x: auto;
    scrollbar-width: none;
    margin: 32px calc(-1 * max(5vw, 24px)) 0;
    padding: 10px max(5vw, 24px);
    background: color-mix(in srgb, var(--bg) 90%, transparent);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--rule);
  }
  .toc a {
    flex: none;
  }
  .toc a.on::before {
    display: none;
  }
  .files .dir,
  .files .sub {
    flex: none;
    padding-left: 0;
  }
  .view {
    margin-top: 12px;
  }
  .cvl {
    margin-top: 16px;
  }
  .icons {
    margin-top: 12px;
  }
}

/* Below 900px on every page but home: a compact header, one quiet row (the name with the terminal icon, then
   the view toggle), so the page starts near the top. The rest of the sidebar is home's. */
@media screen and (max-width: 900px) {
  .side.inner {
    display: block;
  }
  .inner .pin {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 4px 16px;
    padding: 20px 0 0;
  }
  .inner .who {
    padding-top: 0;
  }
  .inner .role,
  .inner .blurb,
  .inner .looking,
  .inner .cvl,
  .inner .toc,
  .inner .icons {
    display: none;
  }
  .inner .view {
    margin-top: 0;
  }
}

@media print {
  .side {
    display: none !important;
  }
}
</style>
