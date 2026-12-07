"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Mode = "singleton" | "naive";
const NODE_COUNTS = [100, 500, 1000] as const;

// Shared singleton IntersectionObserver (mirrors useSmartIntersection)
let sharedObserver: IntersectionObserver | null = null;
const sharedCallbacks = new Map<Element, (visible: boolean) => void>();

function observeSingleton(el: Element, cb: (visible: boolean) => void): () => void {
  if (!sharedObserver && typeof IntersectionObserver !== "undefined") {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          sharedCallbacks.get(entry.target)?.(entry.isIntersecting);
        }
      },
      { rootMargin: "40px" },
    );
  }
  sharedCallbacks.set(el, cb);
  sharedObserver?.observe(el);

  return () => {
    sharedCallbacks.delete(el);
    sharedObserver?.unobserve(el);
    if (sharedCallbacks.size === 0 && sharedObserver) {
      sharedObserver.disconnect();
      sharedObserver = null;
    }
  };
}

function BenchmarkCell({
  index,
  mode,
}: {
  index: number;
  mode: Mode;
}) {
  const [visible, setVisible] = useState(false);

  const singletonRef = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    return observeSingleton(node, setVisible);
  }, []);

  const naiveRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (mode !== "naive" || !naiveRef.current) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setVisible(entries[0].isIntersecting);
      },
      { rootMargin: "40px" },
    );
    obs.observe(naiveRef.current);
    return () => obs.disconnect();
  }, [mode]);

  return (
    <div
      ref={mode === "singleton" ? singletonRef : naiveRef}
      className={`h-7 rounded-sm border text-[10px] font-mono flex items-center justify-center transition-colors ${
        visible
          ? "border-accent/40 bg-accent/10 text-accent"
          : "border-white/[0.04] bg-white/[0.01] text-zinc-700"
      }`}
    >
      #{index + 1}
    </div>
  );
}

export default function LiveStressTest() {
  const [mode, setMode] = useState<Mode>("singleton");
  const [count, setCount] = useState<number>(500);
  const [mountMs, setMountMs] = useState<number>(0);
  const [fps, setFps] = useState<number>(60);
  const [runKey, setRunKey] = useState(0);

  const startRef = useRef<number>(0);

  const triggerRun = (nextMode: Mode, nextCount: number) => {
    startRef.current = performance.now();
    setMode(nextMode);
    setCount(nextCount);
    setRunKey((k) => k + 1);
  };

  useEffect(() => {
    if (startRef.current > 0) {
      const id = requestAnimationFrame(() => {
        setMountMs(Math.max(0.1, Number((performance.now() - startRef.current).toFixed(1))));
      });
      return () => cancelAnimationFrame(id);
    }
  }, [runKey, mode, count]);

  useEffect(() => {
    let frames = 0;
    let last = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      frames++;
      if (now - last >= 500) {
        setFps(Math.min(120, Math.round((frames * 1000) / (now - last))));
        frames = 0;
        last = now;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const observerCount = mode === "singleton" ? 1 : count;

  return (
    <section className="py-24 px-6 lg:px-10 max-w-[1400px] mx-auto w-full relative z-10 border-t border-white/[0.04]">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
        <div>
          <span className="section-label mb-4 block">Live Browser Benchmark</span>
          <h2 className="text-3xl md:text-5xl display-heading">
            Feel the O(1) difference.
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex border border-white/10 bg-white/[0.02] p-1">
            <button
              type="button"
              onClick={() => triggerRun("singleton", count)}
              className={`px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider transition-colors ${
                mode === "singleton"
                  ? "bg-accent text-black font-semibold"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              use-web-kit (1 Observer)
            </button>
            <button
              type="button"
              onClick={() => triggerRun("naive", count)}
              className={`px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider transition-colors ${
                mode === "naive"
                  ? "bg-red-500/80 text-white font-semibold"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Standard React ({count} Observers)
            </button>
          </div>

          <div className="flex border border-white/10 bg-white/[0.02] p-1">
            {NODE_COUNTS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => triggerRun(mode, n)}
                className={`px-2.5 py-1.5 text-[11px] font-mono transition-colors ${
                  count === n
                    ? "bg-white text-black font-semibold"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Telemetry Strip */}
      <div className="grid grid-cols-3 gap-px bg-white/[0.05] border border-white/[0.06] mb-4">
        <div className="bg-background p-5">
          <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-1">
            Active Observers
          </div>
          <div
            className={`text-2xl md:text-3xl font-mono font-bold tabular-nums ${
              mode === "singleton" ? "text-accent" : "text-red-400"
            }`}
          >
            {observerCount}
          </div>
        </div>
        <div className="bg-background p-5">
          <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-1">
            Mount / Commit
          </div>
          <div className="text-2xl md:text-3xl font-mono font-bold text-white tabular-nums">
            {mountMs}ms
          </div>
        </div>
        <div className="bg-background p-5">
          <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-1">
            Live Frame Rate
          </div>
          <div className="text-2xl md:text-3xl font-mono font-bold text-white tabular-nums">
            {fps} FPS
          </div>
        </div>
      </div>

      {/* Scrollable Node Grid */}
      <div
        key={`${mode}-${count}-${runKey}`}
        className="h-64 overflow-y-auto border border-white/[0.06] bg-white/[0.01] p-4 grid grid-cols-5 sm:grid-cols-10 gap-1.5"
      >
        {Array.from({ length: count }, (_, i) => (
          <BenchmarkCell key={i} index={i} mode={mode} />
        ))}
      </div>
    </section>
  );
}
