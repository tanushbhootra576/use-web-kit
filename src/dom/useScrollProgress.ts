import { useCallback, useState } from "react";

export interface ScrollProgressState {
  progress: number;
  progressX: number;
  scrollY: number;
  scrollX: number;
}

const INITIAL_STATE: ScrollProgressState = {
  progress: 0,
  progressX: 0,
  scrollY: 0,
  scrollX: 0,
};

export function useScrollProgress(): {
  ref: (node: Element | null) => (() => void) | void;
  progress: number;
  progressX: number;
  scrollY: number;
  scrollX: number;
} {
  const [state, setState] = useState<ScrollProgressState>(INITIAL_STATE);

  const ref = useCallback((node: Element | null) => {
    if (!node) return;

    const isRoot = node === document.documentElement || node === document.body;
    const target = isRoot ? window : node;
    let rafId: number | null = null;

    const calculateProgress = () => {
      const scrollTop = isRoot
        ? window.scrollY || document.documentElement.scrollTop
        : node.scrollTop;
      const scrollLeft = isRoot
        ? window.scrollX || document.documentElement.scrollLeft
        : node.scrollLeft;
      const scrollHeight = isRoot
        ? document.documentElement.scrollHeight
        : node.scrollHeight;
      const clientHeight = isRoot
        ? document.documentElement.clientHeight
        : node.clientHeight;
      const scrollWidth = isRoot
        ? document.documentElement.scrollWidth
        : node.scrollWidth;
      const clientWidth = isRoot
        ? document.documentElement.clientWidth
        : node.clientWidth;

      const maxY = scrollHeight - clientHeight;
      const maxX = scrollWidth - clientWidth;
      const progress = maxY > 0 ? Math.min(Math.max(scrollTop / maxY, 0), 1) : 0;
      const progressX = maxX > 0 ? Math.min(Math.max(scrollLeft / maxX, 0), 1) : 0;

      setState((prev) =>
        prev.progress === progress &&
        prev.progressX === progressX &&
        prev.scrollY === scrollTop &&
        prev.scrollX === scrollLeft
          ? prev
          : { progress, progressX, scrollY: scrollTop, scrollX: scrollLeft },
      );
    };

    const scheduleCalc = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        calculateProgress();
      });
    };

    target.addEventListener("scroll", scheduleCalc, { passive: true });
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(scheduleCalc);
      resizeObserver.observe(isRoot ? document.documentElement : node);
    }

    calculateProgress();

    return () => {
      target.removeEventListener("scroll", scheduleCalc);
      resizeObserver?.disconnect();
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };
  }, []);

  return { ref, ...state };
}
