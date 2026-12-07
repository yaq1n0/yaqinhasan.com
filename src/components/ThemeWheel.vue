<template>
  <button
    ref="trigger"
    type="button"
    class="twb"
    aria-haspopup="dialog"
    :aria-expanded="isOpen"
    :aria-controls="isOpen ? popoverId : undefined"
    :aria-label="LABELS.trigger"
    :title="LABELS.triggerTitle"
    @click="toggle"
    @focusout="onFocusOut"
  >
    <i :style="{ '--wheel': WHEEL_CONIC }"></i>
  </button>

  <teleport to="body">
    <div
      v-if="rendered"
      :id="popoverId"
      ref="popover"
      class="tw"
      :class="{ in: entered, settled, browsing: hot !== null }"
      role="dialog"
      :aria-label="LABELS.dialog"
      :style="placement"
      @focusout="onFocusOut"
      @keydown.tab="onTab"
    >
      <div class="tw-dial">
        <!-- The group and its listeners are on a wrapper: Chromium makes an <svg> with a focus listener (focusout) a tab stop -->
        <div ref="dial" class="tw-group" role="radiogroup" :aria-label="LABELS.group" @pointerleave="revert" @focusout="onDialFocusOut">
          <svg :viewBox="`0 0 ${DIAL.size} ${DIAL.size}`">
            <g
              v-for="(wedge, i) in WEDGES"
              :key="wedge.theme.slug"
              :ref="(el) => (segs[i] = el as SVGGElement)"
              class="seg"
              :class="{ hot: i === hot }"
              role="radio"
              :tabindex="i === focusIndex ? 0 : -1"
              :aria-label="wedge.theme.name"
              :aria-checked="i === committed"
              :style="{ '--i': i, '--dx': wedge.dx, '--dy': wedge.dy }"
              @pointerover="onPointerOver($event, i)"
              @click="onClick(i)"
              @keydown="onKeydown($event, i)"
            >
              <path v-for="band in wedge.bands" :key="band.fill + band.d" :d="band.d" :fill="band.fill" />
              <path class="edge" :d="wedge.edge" />
            </g>
          </svg>
        </div>
        <button ref="hub" type="button" class="tw-mode" :aria-label="LABELS.mode(theme.mode.value)" :title="LABELS.modeTitle" @click="theme.cycleMode()">
          <svg v-if="theme.mode.value === 'auto'" viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.3" />
            <path d="M8 2.5a5.5 5.5 0 0 1 0 11z" fill="currentColor" />
          </svg>
          <svg v-else-if="theme.mode.value === 'light'" viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" stroke-width="1.3" />
            <path
              d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1"
              stroke="currentColor"
              stroke-width="1.3"
              stroke-linecap="round"
            />
          </svg>
          <svg v-else viewBox="0 0 16 16" aria-hidden="true">
            <path d="M13.2 9.8A5.6 5.6 0 0 1 6.2 2.8a5.6 5.6 0 1 0 7 7z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" />
          </svg>
          {{ theme.mode.value }}
        </button>
      </div>
      <div class="tw-cap">
        <div class="tw-name">{{ shownTheme.name }}</div>
        <div class="tw-sw"><i v-for="(stop, k) in shownTheme.stops" :key="k" :style="{ background: stop }"></i></div>
        <div class="tw-hint">{{ shownIndex === committed ? LABELS.current : LABELS.keep[previewInput] }}</div>
      </div>
    </div>
  </teleport>
</template>

<script setup lang="ts">
/**
 * The theme wheel: a mini wheel button that opens every theme as a wedge (its five stops, dark at
 * the hub to light at the rim), ordered by hue (src/theme/wheel.ts). Hover or arrow keys preview a
 * theme on the whole page without choosing it; click, Enter or Space keeps it; leaving the wheel
 * goes back. The hub cycles the mode. Esc, a click outside, focus moving elsewhere, or a scroll that moves the
 * trigger (phones) closes it.
 */
import { computed, nextTick, onBeforeUnmount, ref, useId } from "vue";
import { useTheme } from "@/theme/useTheme";
import { DIAL, WEDGES, WHEEL, WHEEL_CONIC, placePopover, wheelIndex } from "@/theme/wheel";
import { themeWheelCopy as LABELS } from "@/data/copy/themeWheel";

/** How long the popover takes to fade out, and when the wedges' staggered entry is over (ms). */
const CLOSE_MS = 200;
const SETTLE_MS = 700;

const theme = useTheme();
const popoverId = `tw-${useId()}`;

const trigger = ref<HTMLButtonElement>();
const popover = ref<HTMLDivElement>();
const dial = ref<HTMLDivElement>();
const hub = ref<HTMLButtonElement>();
const segs: SVGGElement[] = [];

/** `isOpen`: logically open. `rendered`: in the DOM (stays a moment after closing, to fade out). `entered`/`settled`: animation phases. */
const isOpen = ref(false);
const rendered = ref(false);
const entered = ref(false);
const settled = ref(false);
/** The wedge being previewed, or `null`, and what is previewing it (the caption's hint says how to keep it). */
const hot = ref<number | null>(null);
const previewInput = ref<"pointer" | "keyboard">("pointer");
const placement = ref<Record<string, string>>({});
/** Where the trigger was when the popover was placed: if a scroll moves it, the popover would be left behind. */
let placedAt = { left: 0, top: 0 };

const committed = computed(() => wheelIndex(theme.palette.value));
const shownIndex = computed(() => hot.value ?? committed.value);
const shownTheme = computed(() => WHEEL[Math.max(0, shownIndex.value)]);
const focusIndex = computed(() => Math.max(0, shownIndex.value));

let timers: ReturnType<typeof setTimeout>[] = [];
const later = (fn: () => void, ms: number) => timers.push(setTimeout(fn, ms));
const clearTimers = () => {
  timers.forEach(clearTimeout);
  timers = [];
};

function preview(i: number, input: "pointer" | "keyboard") {
  hot.value = i;
  previewInput.value = input;
  theme.previewPalette(WHEEL[i].slug);
}

function revert() {
  if (hot.value === null) return;
  hot.value = null;
  theme.endPreview();
}

function keep(i: number) {
  theme.setPalette(WHEEL[i].slug);
  hot.value = null;
  theme.endPreview();
}

function place() {
  if (!trigger.value || !popover.value) return;
  const anchor = trigger.value.getBoundingClientRect();
  placedAt = { left: anchor.left, top: anchor.top };
  const { left, top, originX, originY } = placePopover(
    anchor,
    { width: popover.value.offsetWidth, height: popover.value.offsetHeight },
    { width: window.innerWidth, height: window.innerHeight }
  );
  placement.value = { left: `${left}px`, top: `${top}px`, "--ox": `${originX}px`, "--oy": `${originY}px` };
}

const focusSeg = (i: number) => segs[i]?.focus({ preventScroll: true });

function onPointerOver(e: PointerEvent, i: number) {
  // Touch has no hover: a tap keeps the theme straight away.
  if (e.pointerType !== "touch" && hot.value !== i) preview(i, "pointer");
}

function onClick(i: number) {
  keep(i);
  focusSeg(i);
}

const ARROWS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

function onKeydown(e: KeyboardEvent, i: number) {
  const d = ARROWS[e.key];
  if (d) {
    e.preventDefault();
    const n = (i + d + WHEEL.length) % WHEEL.length;
    preview(n, "keyboard");
    focusSeg(n);
  } else if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    keep(i);
  }
}

function onDialFocusOut(e: FocusEvent) {
  if (!dial.value?.contains(e.relatedTarget as Node | null)) revert();
}

const inWheel = (node: Node | null) => !!node && (!!popover.value?.contains(node) || !!trigger.value?.contains(node));

/** Focus moved somewhere else on the page (a click outside is onOutsidePointerDown's; `null` is a click on the popover's background, or the window losing focus) */
function onFocusOut(e: FocusEvent) {
  const to = e.relatedTarget as Node | null;
  if (isOpen.value && to && !inWheel(to)) close(false);
}

/**
 * The popover sits at the end of <body>, but belongs after its trigger: Tab past its last control goes on to what
 * follows the trigger, and Shift+Tab before its first goes back to the trigger. Either way the popover closes.
 */
function onTab(e: KeyboardEvent) {
  const stops = [segs[focusIndex.value], hub.value];
  if (e.shiftKey && document.activeElement === stops[0]) {
    e.preventDefault();
    close(true);
  } else if (!e.shiftKey && document.activeElement === stops[stops.length - 1]) {
    // Not prevented: with the trigger focused, the browser's own Tab moves on from there.
    close(true);
  }
}

/** On phones the trigger scrolls with the page while the popover is fixed: close rather than float away from it */
function onScroll() {
  const now = trigger.value?.getBoundingClientRect();
  if (now && (Math.abs(now.left - placedAt.left) > 1 || Math.abs(now.top - placedAt.top) > 1)) close(false);
}

function onOutsidePointerDown(e: PointerEvent) {
  const target = e.target as Node;
  if (popover.value?.contains(target) || trigger.value?.contains(target)) return;
  close(false);
}

function onDocumentKeydown(e: KeyboardEvent) {
  if (e.key === "Escape") {
    e.preventDefault();
    close(true);
  }
}

function listen(on: boolean) {
  if (on) {
    document.addEventListener("pointerdown", onOutsidePointerDown, true);
    document.addEventListener("keydown", onDocumentKeydown);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", onScroll, { passive: true });
  } else {
    document.removeEventListener("pointerdown", onOutsidePointerDown, true);
    document.removeEventListener("keydown", onDocumentKeydown);
    window.removeEventListener("resize", place);
    window.removeEventListener("scroll", onScroll);
  }
}

async function open() {
  if (isOpen.value) return;
  clearTimers();
  isOpen.value = true;
  rendered.value = true;
  entered.value = false;
  settled.value = false;
  hot.value = null;
  listen(true);
  await nextTick();
  place();
  focusSeg(Math.max(0, committed.value));
  // Two frames, so the closed state paints before the transition to open starts.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (!isOpen.value) return;
      entered.value = true;
      later(() => (settled.value = true), SETTLE_MS);
    })
  );
}

function close(refocus: boolean) {
  if (!isOpen.value) return;
  revert();
  clearTimers();
  isOpen.value = false;
  entered.value = false;
  listen(false);
  later(() => (rendered.value = false), CLOSE_MS);
  if (refocus) trigger.value?.focus();
}

const toggle = () => (isOpen.value ? close(true) : open());

onBeforeUnmount(() => {
  if (isOpen.value) {
    revert();
    listen(false);
  }
  clearTimers();
});

defineExpose({ open, close, isOpen });
</script>

<style scoped>
/* The trigger: a 16px mini wheel with a hole, in the sidebar's icon row */
.twb {
  display: inline-flex;
  width: 32px;
  height: 32px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  background: none;
  border-radius: 6px;
}
.icons .twb {
  margin-left: -7px;
}
.twb i {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--wheel);
  -webkit-mask: radial-gradient(circle, transparent 3.5px, #000 4px);
  mask: radial-gradient(circle, transparent 3.5px, #000 4px);
  opacity: 0.8;
  transition:
    opacity 0.2s,
    transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.twb:hover i,
.twb[aria-expanded="true"] i {
  opacity: 1;
  transform: rotate(60deg);
}

/* The popover */
.tw {
  position: fixed;
  z-index: 40;
  width: 272px;
  padding: 14px 14px 16px;
  background: var(--bg);
  color: var(--ink);
  border: 1px solid var(--rule);
  border-radius: 16px;
  box-shadow:
    0 1px 2px rgb(0 0 0 / 0.06),
    0 16px 40px -12px rgb(0 0 0 / 0.28);
  opacity: 0;
  transform: scale(0.96);
  transform-origin: var(--ox, 20px) var(--oy, 0);
  transition:
    opacity 0.18s,
    transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.tw.in {
  opacity: 1;
  transform: none;
}
.tw-dial {
  position: relative;
  width: 244px;
  height: 244px;
}
.tw-group,
.tw-dial svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

/* Wedges: fan in one after another, nudge out when previewed (4px) or chosen (7px) */
.tw .seg {
  cursor: pointer;
  outline: none;
  transform-box: view-box;
  transform-origin: 50% 50%;
  transform: rotate(-24deg) scale(0.7);
  opacity: 0;
  transition:
    transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1),
    opacity 0.3s,
    filter 0.2s;
  transition-delay: calc(var(--i) * 14ms);
}
.tw.in .seg {
  transform: none;
  opacity: 1;
}
.tw.in.settled .seg {
  transition-delay: 0s;
}
.tw.in .seg.hot {
  transform: translate(calc(var(--dx) * 4px), calc(var(--dy) * 4px));
}
.tw.in .seg[aria-checked="true"] {
  transform: translate(calc(var(--dx) * 7px), calc(var(--dy) * 7px));
}
.tw.browsing .seg:not(.hot):not([aria-checked="true"]) {
  opacity: 0.45;
}
.tw .seg .edge {
  fill: none;
  stroke: transparent;
  stroke-width: 1.5;
  vector-effect: non-scaling-stroke;
}
.tw .seg[aria-checked="true"] .edge {
  stroke: var(--ink);
}
.tw .seg:focus-visible .edge {
  stroke: var(--accent);
  stroke-width: 2.5;
}

/* The hub: cycles auto, light, dark */
.tw-mode {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 76px;
  height: 76px;
  margin: -38px 0 0 -38px;
  border-radius: 50%;
  border: 1px solid var(--rule);
  background: var(--bg);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  padding: 0;
  font: 500 10.5px/1 var(--font-mono);
  letter-spacing: 0.04em;
  color: var(--mute);
  transition:
    color 0.2s,
    border-color 0.2s;
}
.tw-mode:hover {
  color: var(--ink);
  border-color: color-mix(in srgb, var(--ink) 30%, transparent);
}
.tw-mode svg {
  width: 16px;
  height: 16px;
}
.tw-mode:focus-visible {
  outline-offset: 3px;
  border-radius: 50%;
}

/* Caption: the shown theme's name, its five stops, and whether it is the current one */
.tw-cap {
  margin-top: 14px;
  text-align: center;
}
.tw-name {
  font-size: 14px;
  font-weight: 500;
  line-height: 1.3;
}
.tw-sw {
  display: flex;
  width: 132px;
  height: 6px;
  margin: 8px auto 0;
  border-radius: 3px;
  overflow: hidden;
}
.tw-sw i {
  flex: 1;
}
.tw-hint {
  margin-top: 8px;
  font: 11px/1.3 var(--font-mono);
  color: var(--mute);
}

@media (prefers-reduced-motion: reduce) {
  .tw,
  .tw .seg,
  .twb i {
    transition: none !important;
  }
  .tw .seg {
    transform: none;
    opacity: 1;
  }
}
</style>
