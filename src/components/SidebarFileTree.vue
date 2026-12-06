<template>
  <!-- The agent view's nav: the site's files in tree order, folders collapsed except the shown file's (or the shown folder).
       SiteSidebar.vue lays it out as its .toc, like the human view's nav. -->
  <nav class="toc files" aria-label="Files">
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
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useView } from "@/composables/useView";
import { nodeName } from "@/site/shell";
import { siteTree, type SiteFile, type SiteNode } from "@/site/tree";

/** Folders opened (or closed) by hand; the shown file's folder (or the shown folder) starts open. SiteSidebar.vue holds
    them, so they outlive a switch to the human view and back. */
const toggled = defineModel<Set<string>>("toggled", { required: true });

const { agentNode } = useView();
const tree = siteTree();

const toggleDir = (path: string) => {
  const next = new Set(toggled.value);
  if (!next.delete(path)) next.add(path);
  toggled.value = next;
};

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
</script>

<style scoped>
/* Rows are tighter than the human view's nav so the largest open folder (projects/) fits a 900px-high window;
   on shorter windows the tree scrolls on its own. .toc.files outranks SiteSidebar.vue's .toc margin. */
.toc.files {
  margin-top: 24px;
}
.files {
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: thin;
}
/* Files: the nav's links (SiteSidebar.vue's .toc a), in mono */
.files a {
  padding: 0;
  color: var(--mute);
  text-decoration: none;
  display: flex;
  align-items: center;
  width: max-content;
  transition: color 0.2s;
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 17px;
}
/* Hover only where there's a pointer, so a tapped link doesn't look active on phones */
@media (hover: hover) {
  .files a:hover {
    color: var(--ink);
  }
}
.files a.on {
  color: var(--accent);
  font-weight: 500;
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

/* Below 900px the nav is one sticky row (SiteSidebar.vue): no wrapping, no indent */
@media (max-width: 900px) {
  .files a,
  .files .dir {
    flex: none;
  }
  .files .sub {
    padding-left: 0;
  }
  /* SiteSidebar.vue's sticky .toc row hides its scrollbar; restated here so it does not hang on stylesheet order */
  .toc.files {
    scrollbar-width: none;
  }
}
</style>
