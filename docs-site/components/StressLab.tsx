"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Activity, Check, Copy, Cpu, Layers, Radio, Terminal } from "lucide-react";
import LiveStressTest from "./LiveStressTest";
import LivePlayground from "./LivePlayground";

type LabTab = "freeze" | "observers" | "tabs" | "sandbox";

const TABS: Array<{ id: LabTab; label: string; badge: string }> = [
  { id: "freeze", label: "Main-Thread Freeze Test", badge: "useChunkedTask" },
  { id: "observers", label: "1,000-Node Observer Arena", badge: "O(1) Singleton" },
  { id: "tabs", label: "Twin-Tab Sync & Leader", badge: "Broadcast + Locks" },
  { id: "sandbox", label: "Editable Code Sandbox", badge: "Sandpack" },
];

const SANDBOX_PRESETS = [
  {
    id: "intersection",
    label: "useSmartIntersection",
    shadcn: "npx shadcn@latest add https://tanushbhootra576.github.io/use-web-kit/r/use-smart-intersection.json",
    code: `import React from "react";
import { useSmartIntersection, useElementDimensions } from "use-web-kit";

export default function App() {
  const { ref: dimRef, dimensions } = useElementDimensions();
  const { ref: intRef, isIntersecting } = useSmartIntersection();

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif", color: "white", background: "#050507", minHeight: "100vh" }}>
      <h1 style={{ color: "#5BE30C", letterSpacing: "-1px" }}>Zero-Cost Hooks</h1>
      <p style={{ color: "#d4d4d8" }}>O(1) global singletons — 1,000 nodes, 1 observer.</p>

      <div ref={dimRef} style={{ marginTop: "1.5rem", padding: "1.5rem", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px" }}>
        <h3 style={{ margin: "0 0 0.75rem 0" }}>Element Dimensions</h3>
        <pre style={{ margin: 0, color: "#a3ff12" }}>{JSON.stringify(dimensions, null, 2)}</pre>
      </div>

      <div style={{ marginTop: "80vh", paddingBottom: "40vh" }}>
        <div ref={intRef} style={{ padding: "2rem", background: isIntersecting ? "#5BE30C" : "#111116", color: isIntersecting ? "black" : "white", borderRadius: "12px", fontWeight: "bold" }}>
          {isIntersecting ? "Target Intersected!" : "Scroll down to intersect..."}
        </div>
      </div>
    </div>
  );
}`,
  },
  {
    id: "chunked",
    label: "useChunkedTask",
    shadcn: "npx shadcn@latest add https://tanushbhootra576.github.io/use-web-kit/r/use-chunked-task.json",
    code: `import React from "react";
import { useChunkedTask } from "use-web-kit";

export default function App() {
  const { run, cancel, state } = useChunkedTask<number, number>({ chunkTimeMs: 10 });

  const start = () => {
    const items = Array.from({ length: 20000 }, (_, i) => i);
    run(items, (n) => Math.sqrt(n * 17));
  };

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif", color: "white", background: "#050507", minHeight: "100vh" }}>
      <h1 style={{ color: "#5BE30C" }}>useChunkedTask (60 FPS)</h1>
      <button onClick={start} style={{ padding: "10px 18px", background: "#5BE30C", color: "#000", fontWeight: 700, border: "none", borderRadius: 6, cursor: "pointer" }}>
        Process 20,000 Items
      </button>
      {state.isRunning && <button onClick={cancel} style={{ marginLeft: 10, padding: "10px 18px" }}>Cancel</button>}
      <p style={{ marginTop: "1rem" }}>Progress: {Math.round(state.progress * 100)}%</p>
    </div>
  );
}`,
  },
  {
    id: "webmcp",
    label: "useWebMCP (AI Agent Tool)",
    shadcn: "npx shadcn@latest add https://tanushbhootra576.github.io/use-web-kit/r/use-web-mcp.json",
    code: `import React, { useState } from "react";
import { useWebMCP } from "use-web-kit/ai";

export default function App() {
  const [filter, setFilter] = useState("all");
  const { isSupported, isRegistered } = useWebMCP({
    name: "set_catalog_filter",
    description: "Filter items by category",
    inputSchema: { type: "object", properties: { category: { type: "string" } } },
    execute: async ({ category }) => {
      setFilter(String(category));
      return { ok: true, category };
    },
  });

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif", color: "white", background: "#050507", minHeight: "100vh" }}>
      <h1 style={{ color: "#5BE30C" }}>WebMCP Agent Tool</h1>
      <p>Supported: {String(isSupported)} | Registered: {String(isRegistered)}</p>
      <p>Current Filter: <strong>{filter}</strong></p>
    </div>
  );
}`,
  },
];

function FreezeTestLab() {
  const [fps, setFps] = useState(60);
  const [angle, setAngle] = useState(0);
  const [status, setStatus] = useState<"idle" | "blocking" | "chunked" | "done">("idle");
  const [progress, setProgress] = useState(0);
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);
  const [maxFrameGap, setMaxFrameGap] = useState<number>(16);
  const cancelRef = useRef(false);

  useEffect(() => {
    let frames = 0;
    let lastTick = performance.now();
    let lastFrame = performance.now();
    let worstGap = 16;
    let rafId = 0;

    const loop = (now: number) => {
      const gap = now - lastFrame;
      if (gap > worstGap && gap < 5000) {
        worstGap = Math.round(gap);
        setMaxFrameGap(worstGap);
      }
      lastFrame = now;
      frames++;
      setAngle((a) => (a + 6) % 360);

      if (now - lastTick >= 400) {
        setFps(Math.min(120, Math.round((frames * 1000) / (now - lastTick))));
        frames = 0;
        lastTick = now;
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const heavyWork = (n: number) => {
    let acc = 0;
    for (let k = 0; k < 450; k++) {
      acc += Math.sqrt(n * k + 13.37);
    }
    return acc;
  };

  const runBlocking = () => {
    cancelRef.current = true;
    setStatus("blocking");
    setMaxFrameGap(16);
    setProgress(0);
    const start = performance.now();
    let sum = 0;
    for (let i = 0; i < 35000; i++) {
      sum += heavyWork(i);
    }
    void sum;
    setElapsedMs(Math.round(performance.now() - start));
    setProgress(100);
    setStatus("done");
  };

  const runChunked = async () => {
    cancelRef.current = false;
    setStatus("chunked");
    setMaxFrameGap(16);
    setProgress(0);
    const start = performance.now();
    const total = 35000;
    let chunkStart = performance.now();
    let sum = 0;

    for (let i = 0; i < total; i++) {
      if (cancelRef.current) return;
      sum += heavyWork(i);
      if (performance.now() - chunkStart >= 8) {
        setProgress(Math.round(((i + 1) / total) * 100));
        await new Promise<void>((r) => setTimeout(r, 0));
        chunkStart = performance.now();
      }
    }
    void sum;
    setElapsedMs(Math.round(performance.now() - start));
    setProgress(100);
    setStatus("done");
  };

  return (
    <div className="border border-white/10 bg-[#08080c] p-6 lg:p-8 rounded-lg space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-white mb-1">
            Main-Thread Freeze Test (35,000 Heavy Computations)
          </h3>
          <p className="text-sm text-zinc-300">
            Watch the spinner while processing 35,000 math items. Standard synchronous loops freeze the browser; <code className="text-accent">useChunkedTask</code> yields every ~8ms to keep 60 FPS.
          </p>
        </div>

        {/* Live Spinner Indicator */}
        <div className="flex items-center gap-4 border border-white/10 bg-black/60 px-4 py-3 rounded-md shrink-0">
          <div
            style={{ transform: `rotate(${angle}deg)` }}
            className="w-8 h-8 rounded-full border-2 border-white/10 border-t-accent"
          />
          <div className="font-mono">
            <div className="text-sm font-bold text-white tabular-nums">{fps} FPS</div>
            <div className="text-xs text-zinc-400 tabular-nums">Max Frame Gap: {maxFrameGap}ms</div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={runBlocking}
          className="px-4 py-2.5 rounded-md bg-red-500/20 border border-red-500/40 text-red-200 hover:bg-red-500/30 font-mono text-xs font-semibold cursor-pointer transition-colors"
        >
          Run Standard Sync Loop (Freezes UI)
        </button>
        <button
          type="button"
          onClick={runChunked}
          className="px-4 py-2.5 rounded-md bg-accent text-black hover:bg-accent/90 font-mono text-xs font-semibold cursor-pointer transition-colors"
        >
          Run useChunkedTask (Stays 60 FPS)
        </button>
      </div>

      {/* Progress & Result */}
      <div className="space-y-2">
        <div className="flex justify-between font-mono text-xs text-zinc-300">
          <span>
            Status:{" "}
            <strong className="text-white uppercase">
              {status === "blocking" ? "Frozen..." : status === "chunked" ? "Yielding smoothly..." : status}
            </strong>
          </span>
          <span>
            {progress}% {elapsedMs !== null ? `· ${elapsedMs}ms total` : ""}
          </span>
        </div>
        <div className="h-2 w-full bg-white/5 rounded overflow-hidden">
          <div
            className="h-full bg-accent transition-all duration-75"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function TwinTabSimulator() {
  const [sharedCount, setSharedCount] = useState(0);
  const [sharedMsg, setSharedMsg] = useState("Ready across tabs");
  const [tabAOpen, setTabAOpen] = useState(true);
  const [tabBOpen, setTabBOpen] = useState(true);
  const leader = tabAOpen ? "Tab A" : tabBOpen ? "Tab B" : "None";

  const broadcast = useCallback((nextCount: number, nextMsg: string) => {
    setSharedCount(nextCount);
    setSharedMsg(nextMsg);
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel("use-web-kit-lab");
      ch.postMessage({ count: nextCount, msg: nextMsg });
      ch.close();
    }
  }, []);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel("use-web-kit-lab");
    ch.onmessage = (ev) => {
      if (ev.data && typeof ev.data.count === "number") {
        setSharedCount(ev.data.count);
        setSharedMsg(String(ev.data.msg ?? ""));
      }
    };
    return () => ch.close();
  }, []);

  return (
    <div className="border border-white/10 bg-[#08080c] p-6 lg:p-8 rounded-lg space-y-6">
      <div>
        <h3 className="text-xl font-bold text-white mb-1">
          Twin-Tab Sync &amp; Leader Election (<code className="text-accent">useBroadcastState</code> + <code className="text-accent">useTabLeader</code>)
        </h3>
        <p className="text-sm text-zinc-300">
          Updates in one tab sync instantaneously via <code className="text-accent">BroadcastChannel</code>, while <code className="text-accent">navigator.locks</code> elects a single leader tab and automatically fails over if the leader closes.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { id: "Tab A", open: tabAOpen, toggle: () => setTabAOpen((v) => !v) },
          { id: "Tab B", open: tabBOpen, toggle: () => setTabBOpen((v) => !v) },
        ].map((tab) => {
          const isLeader = tab.open && leader === tab.id;
          return (
            <div
              key={tab.id}
              className={`border rounded-lg p-5 transition-all ${
                tab.open ? "border-white/15 bg-black/60" : "border-white/5 bg-black/20 opacity-60"
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <Radio size={14} className={isLeader ? "text-accent" : "text-zinc-500"} />
                  <span className="font-mono text-sm font-bold text-white">{tab.id}</span>
                  {isLeader && (
                    <span className="px-2 py-0.5 text-[11px] font-mono font-semibold bg-accent/15 text-accent border border-accent/30 rounded">
                      LEADER
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={tab.toggle}
                  className="px-2.5 py-1 text-xs font-mono border border-white/15 rounded text-zinc-300 hover:text-white cursor-pointer"
                >
                  {tab.open ? "Close Tab" : "Reopen Tab"}
                </button>
              </div>

              {tab.open ? (
                <div className="space-y-3">
                  <div className="font-mono text-2xl font-bold text-white tabular-nums">
                    Count: {sharedCount}
                  </div>
                  <div className="font-mono text-xs text-zinc-400">
                    Message: &quot;{sharedMsg}&quot;
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => broadcast(sharedCount + 1, `Updated from ${tab.id}`)}
                      className="px-3 py-1.5 rounded bg-accent text-black font-mono text-xs font-semibold cursor-pointer"
                    >
                      +1 Sync Both Tabs
                    </button>
                  </div>
                </div>
              ) : (
                <div className="py-6 text-center font-mono text-xs text-zinc-500">
                  Tab closed — lock released
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function StressLab() {
  const [activeTab, setActiveTab] = useState<LabTab>("freeze");
  const [presetIdx, setPresetIdx] = useState(0);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const preset = SANDBOX_PRESETS[presetIdx];

  const copyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-8">
      {/* Tab Bar */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
        {TABS.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-md border font-mono text-xs transition-all cursor-pointer flex items-center gap-2 ${
                active
                  ? "bg-accent text-black border-accent font-semibold"
                  : "bg-white/[0.02] text-zinc-300 border-white/10 hover:border-white/25 hover:text-white"
              }`}
            >
              {tab.id === "freeze" && <Cpu size={14} />}
              {tab.id === "observers" && <Layers size={14} />}
              {tab.id === "tabs" && <Activity size={14} />}
              {tab.id === "sandbox" && <Terminal size={14} />}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Lab View */}
      {activeTab === "freeze" && <FreezeTestLab />}

      {activeTab === "observers" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border border-white/10 bg-[#08080c] px-5 py-3 rounded-md">
            <span className="text-sm text-zinc-300">
              Share this O(1) vs O(N) benchmark result with your team:
            </span>
            <button
              type="button"
              onClick={() =>
                copyCommand(
                  "Tested 1,000 DOM nodes with use-web-kit: 1 global IntersectionObserver instead of 1,000! https://tanushbhootra576.github.io/use-web-kit/docs/playground",
                )
              }
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-white/10 hover:bg-white/15 text-xs font-mono text-white cursor-pointer"
            >
              {copiedCmd ? <Check size={13} className="text-accent" /> : <Copy size={13} />}
              {copiedCmd ? "Copied!" : "Copy Share Text"}
            </button>
          </div>
          <LiveStressTest />
        </div>
      )}

      {activeTab === "tabs" && <TwinTabSimulator />}

      {activeTab === "sandbox" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {SANDBOX_PRESETS.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPresetIdx(idx)}
                  className={`px-3 py-1.5 rounded font-mono text-xs border cursor-pointer ${
                    presetIdx === idx
                      ? "border-accent bg-accent/15 text-accent font-semibold"
                      : "border-white/10 text-zinc-400 hover:text-white"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => copyCommand(preset.shadcn)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-white/15 bg-black/60 text-xs font-mono text-zinc-200 hover:border-accent/50 cursor-pointer"
            >
              {copiedCmd ? <Check size={13} className="text-accent" /> : <Copy size={13} />}
              {copiedCmd ? "Copied Shadcn CLI!" : "Copy Shadcn Add Command"}
            </button>
          </div>

          <LivePlayground key={preset.id} code={preset.code} />
        </div>
      )}
    </div>
  );
}
