<template>
  <!-- The terminal, in its pane (SiteLayout.vue, TUI mode): a header strip, then the output and the prompt line -->
  <div class="term" :class="{ full: isFull }" @click="focusFromClick">
    <header class="bar">
      <span class="id">{{ identity }}</span>
      <button
        type="button"
        class="tbtn full"
        :aria-label="isFull ? 'Exit full screen' : 'Full screen'"
        :title="isFull ? 'Exit full screen' : 'Full screen'"
        :aria-pressed="isFull"
        @click.stop="send('fullscreen')"
      >
        <icon-collapse v-if="isFull" />
        <icon-expand v-else />
      </button>
      <button type="button" class="tbtn" aria-label="Close terminal" title="Close terminal" @click.stop="send('close')">
        <icon-close />
      </button>
    </header>

    <div ref="terminalBody" class="body">
      <!-- A link followed from the output shows its page: full screen drops to split -->
      <div class="out" role="log" aria-live="polite" @click="followed">
        <div v-for="(line, index) in outputLines" :key="index" :class="[line.type, { row: line.row }]">
          <span v-if="line.prompt" class="ps">{{ `${line.prompt} ` }}</span>
          <!-- A two-column row (help): the term, then its description in a column of its own -->
          <template v-if="line.row">
            <span class="term-col">{{ partText(line.parts.slice(0, 1)) }}</span>
            <span class="def-col">{{ partText(line.parts.slice(1)) }}</span>
          </template>
          <template v-for="(part, i) in line.row ? [] : line.parts" :key="i">
            <template v-if="typeof part === 'string'">{{ part }}</template>
            <router-link v-else-if="part.href && part.route" :to="part.href">{{ part.text }}</router-link>
            <a v-else-if="part.href" :href="part.href">{{ part.text }}</a>
            <span v-else :class="{ nowrap: part.nowrap }">{{ part.text }}</span>
          </template>
        </div>
      </div>

      <div class="line">
        <label for="term-in" class="ps">{{ prompt }}</label>
        <input
          id="term-in"
          ref="terminalInput"
          v-model="currentInput"
          type="text"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          @keydown.enter.prevent="handleExecuteCommand"
          @keydown.up.prevent="navigateHistory('up')"
          @keydown.down.prevent="navigateHistory('down')"
          @keydown.tab.prevent="handleTab"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { useTerminalOutput } from "@/composables/terminal/useTerminalOutput";
import { useTerminalCommands } from "@/composables/terminal/useTerminalCommands";
import { useTerminalLogic } from "@/composables/terminal/useTerminalLogic";
import { useTerminalHistory } from "@/composables/terminal/useTerminalHistory";
import { completeLine } from "@/composables/terminal/complete";
import { useTui } from "@/composables/terminal/useTui";
import IconExpand from "@/components/icons/IconExpand.vue";
import IconCollapse from "@/components/icons/IconCollapse.vue";
import IconClose from "@/components/icons/IconClose.vue";
import { homeModel } from "@/site/models";
import { promptPath } from "@/site/shell";
import type { OutputPart } from "@/data/terminal/Command";

const { mode, send } = useTui();
const isFull = computed(() => mode.value === "full");

const terminalBody = ref<HTMLElement | null>(null);
const terminalInput = ref<HTMLInputElement | null>(null);
const currentInput = ref("");

const { outputLines, addOutput, addCommand, clear } = useTerminalOutput(terminalBody);
const { commands, cwd, isDevMode } = useTerminalCommands(addOutput, clear);
const { executeCommand } = useTerminalLogic(commands, addOutput);
const { addToHistory, navigateHistory: navigateHistoryFn } = useTerminalHistory();

// guest@yaqin:~/projects$ ; dev mode swaps the user for `dev` (dev@yaqin:~/projects$), since the path is now the cwd.
// The header strip shows the same identity, without the `$`.
const identity = computed(() => `${isDevMode.value ? "dev" : "guest"}@yaqin:${promptPath(cwd.value)}`);
const prompt = computed(() => `${identity.value}$`);

/** The text of some output parts, links and all */
const partText = (parts: OutputPart[]) => parts.map((p) => (typeof p === "string" ? p : p.text)).join("");

function run(input: string) {
  addCommand(prompt.value, input);
  if (!input.trim()) return;
  addToHistory(input.trim());
  executeCommand(input);
}

// Enter's default is prevented: `exit` moves focus to the terminal icon mid-keystroke, and the
// keypress would otherwise click it and reopen the terminal.
function handleExecuteCommand() {
  const input = currentInput.value;
  currentInput.value = "";
  run(input);
}

function navigateHistory(direction: "up" | "down") {
  currentInput.value = navigateHistoryFn(direction);
}

/**
 * Tab completes the last word. Several candidates are listed as a shell does: the line as typed,
 * echoed under its prompt, then the candidates as one block; the input keeps the common prefix.
 */
function handleTab() {
  const input = currentInput.value;
  const done = completeLine(commands.value, input);
  if (!done) return;
  if (done.matches.length) {
    addCommand(prompt.value, input);
    addOutput(
      "output",
      done.matches.flatMap((name, i) => [...(i ? ["  "] : []), { text: name, nowrap: true }])
    );
  }
  currentInput.value = done.line;
}

function focus() {
  terminalInput.value?.focus({ preventScroll: true });
}

/**
 * A link clicked in the output shows its page (an in-app route navigates; the rest leave the site).
 * Not a click that opens elsewhere (a modifier key or another button): this tab stays put.
 */
function followed(e: MouseEvent) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if ((e.target as HTMLElement).closest("a")) send("navigate");
}

/** A click anywhere in the terminal focuses the input, unless it follows a link or selects text */
function focusFromClick(e: MouseEvent) {
  if ((e.target as HTMLElement).closest("a, button") || window.getSelection()?.toString()) return;
  focus();
}

onMounted(() => {
  addOutput("dim", `${new URL(homeModel().url).host} terminal. Type help for commands.`);
  run("whoami");
  focus();
});

defineExpose({ focus, run });
</script>

<style scoped>
/* Fills its pane (SiteLayout.vue sizes it): header strip, then output and prompt scrolling together */
.term {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--surface);
  font: 13px/1.5 var(--font-mono);
  animation: slide 0.18s ease-out;
}
@keyframes slide {
  from {
    opacity: 0;
    transform: translateX(-8px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .term {
    animation: none;
  }
}

/* Header strip: who and where on the left, full screen and close on the right */
.bar {
  flex: none;
  display: flex;
  align-items: center;
  gap: 4px;
  height: 44px;
  padding: 0 10px 0 20px;
  border-bottom: 1px solid var(--rule);
  color: var(--mute);
  font-size: 12px;
}
.id {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* Icon buttons in the sidebar icons' style */
.tbtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--mute);
  border-radius: 6px;
  transition:
    color 0.2s,
    background 0.2s;
}
.tbtn:hover {
  color: var(--ink);
  background: color-mix(in srgb, var(--ink) 6%, transparent);
}
.tbtn :deep(svg) {
  width: 15px;
  height: 15px;
}
/* Small screens are always full screen */
@media (max-width: 900px) {
  .tbtn.full {
    display: none;
  }
}

.body {
  /* help's rows lay out by the pane's width */
  container-type: inline-size;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 14px 20px 20px;
  scrollbar-width: thin;
}

/* Full screen: a wider margin, like the site's */
@media (min-width: 901px) {
  .term.full .bar {
    padding-left: max(20px, 4vw);
    padding-right: max(10px, calc(4vw - 10px));
  }
  .term.full .body {
    padding-inline: max(20px, 4vw);
  }
}

.out {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
/* Keep blank lines (e.g. in `cat` output) one line tall */
.out > div {
  min-height: 1.5em;
}
.out .nowrap {
  white-space: nowrap;
}
/* help: the term in its own column, the description wrapping under itself (a hanging indent);
   in a narrow pane (the 400px split, phones) the term sits above its description, which is indented */
.out .row {
  display: grid;
  grid-template-columns: 22ch minmax(0, 1fr);
  column-gap: 1ch;
  padding-left: 2ch;
}
@container (max-width: 520px) {
  .out .row {
    grid-template-columns: minmax(0, 1fr);
  }
  .out .row .def-col {
    margin-left: 2ch;
    color: var(--mute);
  }
}
.out .dim {
  color: var(--mute);
}
.out .error {
  color: light-dark(#b00020, #ff8a80);
}

.ps {
  color: var(--mute);
}
.line {
  display: flex;
  gap: 0.6ch;
  align-items: baseline;
}
.term:focus-within .line .ps {
  color: var(--accent);
}

input {
  flex: 1;
  min-width: 0;
  font: inherit;
  /* 16px stops iOS zooming into the field */
  font-size: 16px;
  color: var(--ink);
  background: transparent;
  border: 0;
  padding: 0.2em 0;
  outline: none;
  caret-color: var(--accent);
}
</style>
