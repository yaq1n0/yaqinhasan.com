<template>
  <!-- Resizes the terminal pane in split mode: drag; arrow keys (Shift, PageUp/PageDown for bigger steps), Home/End for
       the narrowest/widest; double-click resets -->
  <div
    class="divider"
    :class="{ dragging }"
    role="separator"
    aria-orientation="vertical"
    aria-label="Resize terminal"
    aria-controls="terminal"
    :aria-valuenow="paneWidth"
    :aria-valuemin="PANE.min"
    :aria-valuemax="maxPaneWidth"
    tabindex="0"
    @pointerdown="down"
    @pointermove="move"
    @pointerup="up"
    @pointercancel="up"
    @lostpointercapture="up"
    @dblclick="setWidth(PANE.default)"
    @keydown="key"
  />
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useTui } from "@/composables/terminal/useTui";
import { PANE, keyWidth } from "@/composables/terminal/tui";

const { paneWidth, maxPaneWidth, setWidth } = useTui();

const dragging = ref(false);
let startX = 0;
let startWidth = 0;

// While dragging, the pointer is captured (moves outside the divider still reach it) and the page
// can't select text; the width is stored once, on release.
const down = (e: PointerEvent) => {
  if (e.button !== 0) return;
  e.preventDefault();
  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  startX = e.clientX;
  startWidth = paneWidth.value;
  dragging.value = true;
  document.documentElement.classList.add("resizing");
};

const move = (e: PointerEvent) => {
  if (dragging.value) setWidth(startWidth + e.clientX - startX, false);
};

const up = (e: PointerEvent) => {
  if (!dragging.value) return;
  dragging.value = false;
  document.documentElement.classList.remove("resizing");
  const el = e.currentTarget as HTMLElement;
  if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
  setWidth(paneWidth.value);
};

const key = (e: KeyboardEvent) => {
  const next = keyWidth(e.key, e.shiftKey, paneWidth.value, window.innerWidth);
  if (next === null) return;
  e.preventDefault();
  setWidth(next);
};
</script>

<style scoped>
/* An 11px grab area (invisible) straddling the terminal pane's right edge; ::before draws the 1px rule
   (the pane's last pixel column), ::after a small grip in the middle */
.divider {
  position: absolute;
  top: 0;
  right: -5px;
  bottom: 0;
  width: 11px;
  cursor: col-resize;
  touch-action: none;
  z-index: 2;
}
.divider::before {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: 5px;
  width: 1px;
  background: var(--rule);
  transition: background 0.15s;
}
.divider::after {
  content: "";
  position: absolute;
  top: 50%;
  left: 3px;
  width: 5px;
  height: 36px;
  margin-top: -18px;
  border-radius: 3px;
  background: color-mix(in srgb, var(--mute) 45%, var(--bg));
  transition: background 0.15s;
}
.divider:hover::before,
.divider.dragging::before {
  background: var(--mute);
}
.divider:hover::after,
.divider.dragging::after {
  background: var(--mute);
}
.divider:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -3px;
  border-radius: 4px;
}
.divider:focus-visible::after {
  background: var(--accent);
}
@media (prefers-reduced-motion: reduce) {
  .divider::before,
  .divider::after {
    transition: none;
  }
}
</style>
