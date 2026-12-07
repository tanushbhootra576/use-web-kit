import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

export interface LongAnimationFrameScript {
  name?: string;
  entryType?: string;
  startTime?: number;
  duration?: number;
  invoker?: string;
  invokerType?: string;
  windowAttribution?: string;
  executionStart?: number;
  forcedStyleAndLayoutDuration?: number;
  pauseDuration?: number;
  sourceURL?: string;
  sourceFunctionName?: string;
  sourceCharPosition?: number;
}

export interface LongAnimationFrameEntry {
  name: string;
  entryType: string;
  startTime: number;
  duration: number;
  renderStart?: number;
  styleAndLayoutStart?: number;
  firstUIEventTimestamp?: number;
  blockingDuration?: number;
  scripts?: LongAnimationFrameScript[];
}

export interface UseLongAnimationFramesOptions {
  /** Whether to observe long animation frames. @default true */
  enabled?: boolean;
  /** Maximum number of recent entries to retain in state. @default 50 */
  maxEntries?: number;
  /** Minimum frame duration in ms to record (filters shorter LoAFs if set). @default 0 */
  minDuration?: number;
  /** Callback invoked immediately when a matching LoAF entry is observed. */
  onLongFrame?: (entry: LongAnimationFrameEntry) => void;
}

export interface UseLongAnimationFramesReturn {
  /** Whether `PerformanceObserver` supports `"long-animation-frame"`. */
  isSupported: boolean;
  /** Recent recorded long animation frame entries (newest last, capped at `maxEntries`). */
  entries: LongAnimationFrameEntry[];
  /** Most recently recorded long animation frame entry, or `null`. */
  latestEntry: LongAnimationFrameEntry | null;
  /** Total number of matching LoAFs observed since mount or last `clear()`. */
  count: number;
  /** Maximum frame duration observed in ms. */
  maxDuration: number;
  /** Cumulative blocking duration in ms across observed LoAFs. */
  totalBlockingDuration: number;
  /** Reset all recorded entries and counters. */
  clear: () => void;
}

const emptySubscribe = () => () => {};
const getServerSupported = () => false;
const getClientSupported = () =>
  typeof PerformanceObserver !== "undefined" &&
  Array.isArray(PerformanceObserver.supportedEntryTypes) &&
  PerformanceObserver.supportedEntryTypes.includes("long-animation-frame");

/**
 * Observes `long-animation-frame` (LoAF) entries via `PerformanceObserver` to
 * surface main-thread jank, blocking duration, and offending script attributions
 * in real time.
 */
export function useLongAnimationFrames(
  options: UseLongAnimationFramesOptions = {},
): UseLongAnimationFramesReturn {
  const { enabled = true, maxEntries = 50, minDuration = 0, onLongFrame } = options;

  const isSupported = useSyncExternalStore(
    emptySubscribe,
    getClientSupported,
    getServerSupported,
  );

  const [entries, setEntries] = useState<LongAnimationFrameEntry[]>([]);
  const [count, setCount] = useState(0);
  const [maxDuration, setMaxDuration] = useState(0);
  const [totalBlockingDuration, setTotalBlockingDuration] = useState(0);

  const onLongFrameRef = useRef(onLongFrame);
  onLongFrameRef.current = onLongFrame;

  const clear = useCallback(() => {
    setEntries([]);
    setCount(0);
    setMaxDuration(0);
    setTotalBlockingDuration(0);
  }, []);

  useEffect(() => {
    if (!enabled || !isSupported) return;

    const observer = new PerformanceObserver((list) => {
      const raw = list.getEntries() as unknown as LongAnimationFrameEntry[];
      const matching = minDuration > 0 ? raw.filter((e) => e.duration >= minDuration) : raw;
      if (matching.length === 0) return;

      for (const entry of matching) {
        onLongFrameRef.current?.(entry);
      }

      setEntries((prev) => {
        const next = [...prev, ...matching];
        return maxEntries > 0 && next.length > maxEntries
          ? next.slice(next.length - maxEntries)
          : next;
      });
      setCount((prev) => prev + matching.length);
      setMaxDuration((prev) =>
        matching.reduce((max, e) => (e.duration > max ? e.duration : max), prev),
      );
      setTotalBlockingDuration((prev) =>
        matching.reduce((sum, e) => {
          const blocking =
            typeof e.blockingDuration === "number"
              ? e.blockingDuration
              : Math.max(0, e.duration - 50);
          return sum + blocking;
        }, prev),
      );
    });

    try {
      observer.observe({ type: "long-animation-frame", buffered: true } as PerformanceObserverInit);
    } catch {
      observer.disconnect();
      return;
    }

    return () => {
      observer.disconnect();
    };
  }, [enabled, isSupported, maxEntries, minDuration]);

  return {
    isSupported,
    entries,
    latestEntry: entries.length > 0 ? entries[entries.length - 1] : null,
    count,
    maxDuration,
    totalBlockingDuration,
    clear,
  };
}
