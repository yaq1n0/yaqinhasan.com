import { ref, type Ref } from "vue";

/** The line a section's top must pass to become active, as a share of the viewport height */
const ACTIVE_LINE = 0.3;
/** A clicked section has "arrived" when its top is this close to its scroll-margin */
const ARRIVED_PX = 6;
/** A click's highlight is released after this long even if the scroll never arrives */
const LOCK_MS = 2000;
/** Slack when testing for the bottom of the page */
const BOTTOM_PX = 4;

export type ScrollSpy = {
  /** The id of the highlighted section, or null before the spy starts */
  active: Ref<string | null>;
  /** Starts watching the given section ids (elements by id); stops any previous watch. */
  start: (ids: readonly string[]) => void;
  stop: () => void;
  /** Highlights a section at once, holds the highlight until the scroll arrives, and scrolls to it. */
  go: (id: string) => void;
};

/**
 * Scroll spy for the section index, ported from the design (.plan/design.html, makeSpy).
 * A click highlights its link immediately and locks it until the section arrives (its top within
 * 6 px of its scroll-margin, or the page bottom is reached) or 2 s pass. Otherwise the active
 * section is the last one whose top is above 30% of the viewport height; at the very bottom of the
 * page, a section that is already highlighted and still on screen keeps the highlight.
 */
export function useScrollSpy(): ScrollSpy {
  const active = ref<string | null>(null);
  let sections: HTMLElement[] = [];
  let lock = false;
  let target: HTMLElement | null = null;
  let raf = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const atBottom = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - BOTTOM_PX;

  const update = () => {
    raf = 0;
    if (lock || !sections.length) return;
    const line = window.innerHeight * ACTIVE_LINE;
    let cur = sections[0];
    for (const s of sections) if (s.getBoundingClientRect().top <= line) cur = s;
    if (atBottom()) {
      const keep = active.value ? document.getElementById(active.value) : null;
      const r = keep?.getBoundingClientRect();
      cur = keep && r && r.top >= 0 && r.top < window.innerHeight ? keep : sections[sections.length - 1];
    }
    if (cur.id !== active.value) active.value = cur.id;
  };

  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(update);
  };

  const arrived = () => {
    if (!target) return true;
    const top = target.getBoundingClientRect().top;
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    return Math.abs(top - margin) < ARRIVED_PX || atBottom();
  };

  /** From scrollend: release only once the clicked section has arrived. From the timer: always. */
  const release = (e?: Event) => {
    if (e && !arrived()) return;
    lock = false;
    target = null;
    clearTimeout(timer);
  };

  const stop = () => {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("scrollend", release);
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    clearTimeout(timer);
    lock = false;
    target = null;
    sections = [];
  };

  const start = (ids: readonly string[]) => {
    stop();
    sections = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scrollend", release);
    update();
  };

  const go = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    active.value = id;
    lock = true;
    target = el;
    clearTimeout(timer);
    timer = setTimeout(() => release(), LOCK_MS);
    el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return { active, start, stop, go };
}
