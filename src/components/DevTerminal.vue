<template>
  <!-- The design's top-drop terminal (.plan/design.html #term): output, then the prompt line -->
  <section class="term" aria-label="Terminal" @click="focusFromClick">
    <div ref="terminalBody" class="out" role="log" aria-live="polite">
      <div v-for="(line, index) in outputLines" :key="index" :class="line.type">
        <span v-if="line.prompt" class="ps">{{ `${line.prompt} ` }}</span>
        <template v-for="(part, i) in line.parts" :key="i">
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
      <!-- The design's "esc to close" hint, clickable so touch screens (no Esc key) can close it too -->
      <button type="button" class="hint" @click.stop="emit('close')">esc to close</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { useTerminalOutput } from "@/composables/terminal/useTerminalOutput";
import { useTerminalCommands } from "@/composables/terminal/useTerminalCommands";
import { useTerminalLogic } from "@/composables/terminal/useTerminalLogic";
import { useTerminalHistory } from "@/composables/terminal/useTerminalHistory";
import { useTerminalAutoComplete } from "@/composables/terminal/useTerminalAutoComplete";
import { homeModel } from "@/site/models";
import { promptPath } from "@/site/shell";

const emit = defineEmits<{
  close: [];
}>();

const terminalBody = ref<HTMLElement | null>(null);
const terminalInput = ref<HTMLInputElement | null>(null);
const currentInput = ref("");

const { outputLines, addOutput, addCommand, clear } = useTerminalOutput(terminalBody);
const { commands, cwd, isDevMode } = useTerminalCommands(addOutput, clear, () => emit("close"));
const { executeCommand } = useTerminalLogic(commands, addOutput);
const { addToHistory, navigateHistory: navigateHistoryFn } = useTerminalHistory();
const { autoComplete } = useTerminalAutoComplete(commands, addOutput);

// guest@yaqin:~/projects$ ; dev mode swaps the user for `dev` (dev@yaqin:~/projects$), since the path is now the cwd.
const prompt = computed(() => `${isDevMode.value ? "dev" : "guest"}@yaqin:${promptPath(cwd.value)}$`);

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

function handleTab() {
  const completion = autoComplete(currentInput.value);
  if (completion !== null) currentInput.value = completion;
}

function focus() {
  terminalInput.value?.focus({ preventScroll: true });
}

/** A click anywhere in the terminal focuses the input, unless it follows a link or selects text */
function focusFromClick(e: MouseEvent) {
  if ((e.target as HTMLElement).closest("a") || window.getSelection()?.toString()) return;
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
.term {
  max-width: 1080px;
  margin: 0 auto;
  padding: 12px max(5vw, 24px) 14px;
  font: 13px/1.5 var(--font-mono);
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
  .term {
    animation: none;
  }
}

.out {
  max-height: min(16em, 40vh);
  overflow-y: auto;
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
.hint {
  all: unset;
  cursor: pointer;
  color: var(--mute);
  font-size: 12px;
  white-space: nowrap;
}
.hint:hover {
  color: var(--ink);
}
.hint:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: 2px;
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
