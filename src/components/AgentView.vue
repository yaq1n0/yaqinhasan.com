<template>
  <!-- What an agent fetching this page's file receives: the request, the file as served, and Copy.
       A folder page has no file: it shows the folder's `ls -l` instead (nothing is served for it). -->
  <div class="agent" aria-label="Agent view" role="region">
    <p class="req">
      <template v-if="file"
        ><span>GET {{ file.path }}</span
        ><span>200 · {{ type }}</span></template
      >
      <span v-else>$ ls -l {{ displayPath(node.path) }}</span>
    </p>
    <!-- Escaped and only wrapped in spans by highlight(), so its text is exactly the served file -->
    <!-- eslint-disable-next-line vue/no-v-html -->
    <pre v-if="file" class="md" data-agent-file :data-path="file.path" v-html="html" />
    <!-- Columns, so it scrolls sideways rather than wrap; focusable so the keyboard can scroll it -->
    <pre v-else class="md ls" data-agent-listing :data-path="node.path" tabindex="0">{{ text }}</pre>
    <div class="aft">
      <button type="button" class="copy" @click="copy">{{ copyLabel }}</button>
      <a v-if="file" :href="file.path">{{ file.path }}</a>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { SiteDir, SiteFile } from "@/site/tree";
import { highlight } from "@/site/highlight";
import { longListing } from "@/site/shell";
import { displayPath, mediaType } from "@/site/paths";

/** A file (its text as served), or a folder (its listing) */
const props = defineProps<{ node: SiteFile | SiteDir }>();

const file = computed(() => (props.node.kind === "file" ? props.node : undefined));

/** The file as served (the same generator the build writes to dist/), or the folder's listing; without a final newline */
const text = computed(() => (props.node.kind === "file" ? (props.node.content?.() ?? "").replace(/\n$/, "") : longListing(props.node.children).join("\n")));
const html = computed(() => highlight(props.node.path, text.value));
const type = computed(() => mediaType(props.node.path));

const labels = { idle: "Copy", done: "Copied", failed: "Selected, press Cmd/Ctrl+C" } as const;
const copyLabel = ref<string>(labels.idle);
watch(
  () => props.node.path,
  () => (copyLabel.value = labels.idle)
);

/** Copies the file (or listing); where the clipboard is unavailable, selects it for a manual copy */
const copy = async (e: MouseEvent) => {
  try {
    await navigator.clipboard.writeText(file.value ? (file.value.content?.() ?? "") : `${text.value}\n`);
    copyLabel.value = labels.done;
    setTimeout(() => (copyLabel.value = labels.idle), 1500);
  } catch {
    const pre = (e.currentTarget as HTMLElement).closest(".agent")?.querySelector("pre");
    if (pre) window.getSelection()?.selectAllChildren(pre);
    copyLabel.value = labels.failed;
  }
};
</script>

<style scoped>
/* .plan/design.html agentMain(): the request line, the file in mono, then Copy */
.agent {
  max-width: 680px;
}
.req {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  font: 12.5px/1.5 var(--font-mono);
  color: var(--mute);
  border-bottom: 1px solid var(--rule);
  padding-bottom: 12px;
}
.md {
  margin: 16px 0 0;
  font: 13px/1.65 var(--font-mono);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  color: var(--ink);
  tab-size: 2;
}
.md.ls {
  white-space: pre;
  overflow-wrap: normal;
  overflow-x: auto;
}
.md.ls:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.md :deep(.h) {
  font-weight: 600;
}
.md :deep(.q),
.md :deep(.u),
.md :deep(.p) {
  color: var(--mute);
}
.aft {
  margin-top: 24px;
  border-top: 1px solid var(--rule);
  padding-top: 12px;
  display: flex;
  gap: 14px;
  align-items: baseline;
  flex-wrap: wrap;
  color: var(--mute);
  font-size: 12.5px;
}
.aft a {
  color: inherit;
  font-family: var(--font-mono);
}
.copy {
  all: unset;
  cursor: pointer;
  color: var(--ink);
  font-weight: 500;
  padding: 6px 0;
}
.copy:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
</style>
