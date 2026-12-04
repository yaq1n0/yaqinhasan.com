<template>
  <!-- What an agent fetching this page's file receives: the request, the file as served, and Copy -->
  <div class="agent" aria-label="Agent view" role="region">
    <p class="req">
      <span>GET {{ file.path }}</span
      ><span>200 · {{ type }}</span>
    </p>
    <!-- Escaped and only wrapped in spans by highlight(), so its text is exactly the served file -->
    <!-- eslint-disable-next-line vue/no-v-html -->
    <pre class="md" data-agent-file :data-path="file.path" v-html="html" />
    <div class="aft">
      <button type="button" class="copy" @click="copy">{{ copyLabel }}</button>
      <a :href="file.path">{{ file.path }}</a>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { SiteFile } from "@/site/tree";
import { highlight } from "@/site/highlight";
import { mediaType } from "@/site/paths";

const props = defineProps<{ file: SiteFile }>();

/** The file as served (the same generator the build writes to dist/), less its final newline */
const text = computed(() => (props.file.content?.() ?? "").replace(/\n$/, ""));
const html = computed(() => highlight(props.file.path, text.value));
const type = computed(() => mediaType(props.file.path));

const labels = { idle: "Copy", done: "Copied", failed: "Selected, press Cmd/Ctrl+C" } as const;
const copyLabel = ref<string>(labels.idle);
watch(
  () => props.file.path,
  () => (copyLabel.value = labels.idle)
);

/** Copies the file; where the clipboard is unavailable, selects it for a manual copy */
const copy = async (e: MouseEvent) => {
  try {
    await navigator.clipboard.writeText(props.file.content?.() ?? "");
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
