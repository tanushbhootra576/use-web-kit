"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  Code2,
  Copy,
  Cpu,
  Database,
  Layers,
  Play,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import LivePlayground from "./LivePlayground";
import StressLab from "./StressLab";
import LiveStressTest from "./LiveStressTest";

type DomainFilter = "All" | "AI" | "Concurrency" | "DOM" | "State" | "Experimental";

interface SandboxScenario {
  id: string;
  title: string;
  hook: string;
  domain: Exclude<DomainFilter, "All">;
  tagline: string;
  highlight: string;
  docHref: string;
  importPath: string;
  shadcnUrl: string;
  interactiveType: "sandpack" | "stress-freeze" | "stress-observers" | "stress-lab";
  code: string;
}

const SCENARIOS: SandboxScenario[] = [
  {
    id: "chunked-task",
    title: "60 FPS Main-Thread Chunking",
    hook: "useChunkedTask",
    domain: "Concurrency",
    tagline: "Process 35,000+ heavy items without freezing animations or user input.",
    highlight: "< 10ms chunk budget",
    docHref: "/docs/hooks/useChunkedTask",
    importPath: "use-web-kit",
    shadcnUrl: "https://tanushbhootra576.github.io/use-web-kit/r/use-chunked-task.json",
    interactiveType: "stress-freeze",
    code: `import React from "react";
import { useChunkedTask } from "use-web-kit";

export default function App() {
  const { run, cancel, state } = useChunkedTask<number, number>({ chunkTimeMs: 10 });

  const start = () => {
    const items = Array.from({ length: 25000 }, (_, i) => i);
    run(items, (n) => Math.sqrt(n * 17.5));
  };

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif", color: "white", background: "#050507", minHeight: "100vh" }}>
      <h1 style={{ color: "#5BE30C" }}>useChunkedTask (60 FPS)</h1>
      <button onClick={start} style={{ padding: "10px 18px", background: "#5BE30C", color: "#000", fontWeight: 700, border: "none", borderRadius: 6, cursor: "pointer" }}>
        Run 25,000 Items
      </button>
      {state.isRunning && <button onClick={cancel} style={{ marginLeft: 10, padding: "10px 18px" }}>Cancel</button>}
      <p style={{ marginTop: "1rem" }}>Progress: {Math.round(state.progress * 100)}%</p>
    </div>
  );
}`,
  },
  {
    id: "smart-intersection",
    title: "1,000-Node O(1) Observer Arena",
    hook: "useSmartIntersection",
    domain: "DOM",
    tagline: "Observe 1,000 DOM elements using a single global IntersectionObserver.",
    highlight: "1 Observer total",
    docHref: "/docs/hooks/useSmartIntersection",
    importPath: "use-web-kit",
    shadcnUrl: "https://tanushbhootra576.github.io/use-web-kit/r/use-smart-intersection.json",
    interactiveType: "stress-observers",
    code: `import React from "react";
import { useSmartIntersection } from "use-web-kit";

export default function App() {
  const { ref, isIntersecting } = useSmartIntersection({ rootMargin: "100px" });

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif", color: "white", background: "#050507", minHeight: "160vh" }}>
      <h1 style={{ color: "#5BE30C" }}>O(1) Global IntersectionObserver</h1>
      <p style={{ color: "#d4d4d8" }}>Scroll down to trigger the shared singleton observer.</p>
      <div style={{ marginTop: "90vh" }}>
        <div ref={ref} style={{ padding: "2rem", borderRadius: 10, background: isIntersecting ? "#5BE30C" : "#111116", color: isIntersecting ? "#000" : "#fff", fontWeight: 700 }}>
          {isIntersecting ? "Visible in Viewport!" : "Waiting for intersection..."}
        </div>
      </div>
    </div>
  );
}`,
  },
  {
    id: "web-mcp",
    title: "WebMCP Browser AI Agent Tool",
    hook: "useWebMCP",
    domain: "AI",
    tagline: "Expose any React component action directly to browser AI agents via document.modelContext.",
    highlight: "Chrome 150+ WebMCP",
    docHref: "/docs/hooks/useWebMCP",
    importPath: "use-web-kit/ai",
    shadcnUrl: "https://tanushbhootra576.github.io/use-web-kit/r/use-web-mcp.json",
    interactiveType: "sandpack",
    code: `import React, { useState } from "react";
import { useWebMCP } from "use-web-kit/ai";

export default function App() {
  const [query, setQuery] = useState("all");
  const { isSupported, isRegistered } = useWebMCP({
    name: "filter_catalog",
    description: "Filter catalog items by keyword",
    inputSchema: { type: "object", properties: { query: { type: "string" } } },
    execute: async ({ query: q }) => {
      setQuery(String(q));
      return { ok: true, query: q };
    },
  });

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif", color: "white", background: "#050507", minHeight: "100vh" }}>
      <h1 style={{ color: "#5BE30C" }}>useWebMCP Tool</h1>
      <p>Browser Support: {String(isSupported)} | Registered: {String(isRegistered)}</p>
      <p>Active Filter: <strong>{query}</strong></p>
    </div>
  );
}`,
  },
  {
    id: "browser-ai",
    title: "On-Device Local Gemini Nano",
    hook: "useBrowserAI",
    domain: "AI",
    tagline: "Zero-cost, private local LLM streaming via window.LanguageModel with abort control.",
    highlight: "0 API Cost",
    docHref: "/docs/hooks/useBrowserAI",
    importPath: "use-web-kit/ai",
    shadcnUrl: "https://tanushbhootra576.github.io/use-web-kit/r/use-browser-ai.json",
    interactiveType: "sandpack",
    code: `import React, { useState } from "react";
import { useBrowserAI } from "use-web-kit/ai";

export default function App() {
  const [input, setInput] = useState("Explain O(1) React singletons in 1 sentence.");
  const { availability, status, text, promptStreaming, abort } = useBrowserAI({
    systemPrompt: "Be concise and technical.",
  });

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif", color: "white", background: "#050507", minHeight: "100vh" }}>
      <h1 style={{ color: "#5BE30C" }}>useBrowserAI ({availability})</h1>
      <textarea value={input} onChange={(e) => setInput(e.target.value)} style={{ width: "100%", padding: 10, background: "#111116", color: "#fff", border: "1px solid #333" }} />
      <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
        <button onClick={() => promptStreaming(input)} style={{ padding: "10px 16px", background: "#5BE30C", color: "#000", fontWeight: 700, border: "none", borderRadius: 6 }}>
          Stream Local AI
        </button>
        {status === "streaming" && <button onClick={abort}>Abort</button>}
      </div>
      <pre style={{ marginTop: 16, whiteSpace: "pre-wrap", color: "#d4d4d8" }}>{text || "Output appears here..."}</pre>
    </div>
  );
}`,
  },
  {
    id: "tab-leader",
    title: "Multi-Tab Sync & Leader Election",
    hook: "useTabLeader",
    domain: "State",
    tagline: "Elect a single leader tab with navigator.locks and sync state via BroadcastChannel.",
    highlight: "Automatic Failover",
    docHref: "/docs/hooks/useTabLeader",
    importPath: "use-web-kit/state",
    shadcnUrl: "https://tanushbhootra576.github.io/use-web-kit/r/use-tab-leader.json",
    interactiveType: "stress-lab",
    code: `import React from "react";
import { useTabLeader, useBroadcastState } from "use-web-kit/state";

export default function App() {
  const { isLeader, isSupported } = useTabLeader("app-poller");
  const [count, setCount] = useBroadcastState("shared-counter", 0);

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif", color: "white", background: "#050507", minHeight: "100vh" }}>
      <h1 style={{ color: "#5BE30C" }}>{isLeader ? "Leader Tab" : "Follower Tab"}</h1>
      <p>Web Locks Supported: {String(isSupported)}</p>
      <p>Synced Count Across Tabs: <strong>{count}</strong></p>
      <button onClick={() => setCount((c) => c + 1)} style={{ padding: "10px 16px", background: "#5BE30C", color: "#000", fontWeight: 700, border: "none", borderRadius: 6 }}>
        Increment All Tabs
      </button>
    </div>
  );
}`,
  },
  {
    id: "speculation-rules",
    title: "0ms Instant Route Prerendering",
    hook: "useSpeculationRules",
    domain: "Experimental",
    tagline: "Inject <script type='speculationrules'> dynamically for instant page navigations.",
    highlight: "0ms Navigation",
    docHref: "/docs/hooks/useSpeculationRules",
    importPath: "use-web-kit/experimental",
    shadcnUrl: "https://tanushbhootra576.github.io/use-web-kit/r/use-speculation-rules.json",
    interactiveType: "sandpack",
    code: `import React from "react";
import { useSpeculationRules } from "use-web-kit/experimental";

export default function App() {
  const { isSupported, isActive } = useSpeculationRules({
    prefetch: [{ urls: ["/docs/api", "/docs/quick-start"], eagerness: "moderate" }],
  });

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif", color: "white", background: "#050507", minHeight: "100vh" }}>
      <h1 style={{ color: "#5BE30C" }}>useSpeculationRules</h1>
      <p>Supported: {String(isSupported)} | Rules Active: {String(isActive)}</p>
    </div>
  );
}`,
  },
  {
    id: "long-animation-frames",
    title: "Real-Time INP & Jank Telemetry",
    hook: "useLongAnimationFrames",
    domain: "Experimental",
    tagline: "Detect >50ms long animation frames in real time via PerformanceObserver.",
    highlight: "INP Diagnostics",
    docHref: "/docs/hooks/useLongAnimationFrames",
    importPath: "use-web-kit/experimental",
    shadcnUrl: "https://tanushbhootra576.github.io/use-web-kit/r/use-long-animation-frames.json",
    interactiveType: "sandpack",
    code: `import React from "react";
import { useLongAnimationFrames } from "use-web-kit/experimental";

export default function App() {
  const { entries, worstDuration, isSupported, clear } = useLongAnimationFrames({ thresholdMs: 50 });

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif", color: "white", background: "#050507", minHeight: "100vh" }}>
      <h1 style={{ color: "#5BE30C" }}>useLongAnimationFrames</h1>
      <p>Supported: {String(isSupported)} | Worst Frame: {Math.round(worstDuration)}ms</p>
      <p>Recorded Jank Frames: {entries.length}</p>
      <button onClick={clear} style={{ padding: "8px 14px", background: "#222", color: "#fff", border: "1px solid #444", borderRadius: 6 }}>Clear</button>
    </div>
  );
}`,
  },
  {
    id: "element-dimensions",
    title: "O(1) RAF-Batched ResizeObserver",
    hook: "useElementDimensions",
    domain: "DOM",
    tagline: "Measure DOM element dimensions via one shared ResizeObserver coalesced per frame.",
    highlight: "RAF-Batched",
    docHref: "/docs/hooks/useElementDimensions",
    importPath: "use-web-kit",
    shadcnUrl: "https://tanushbhootra576.github.io/use-web-kit/r/use-element-dimensions.json",
    interactiveType: "sandpack",
    code: `import React from "react";
import { useElementDimensions } from "use-web-kit";

export default function App() {
  const { ref, dimensions } = useElementDimensions();

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif", color: "white", background: "#050507", minHeight: "100vh" }}>
      <h1 style={{ color: "#5BE30C" }}>useElementDimensions</h1>
      <div ref={ref} style={{ resize: "both", overflow: "auto", padding: "1.5rem", border: "1px solid #5BE30C", borderRadius: 8, width: 300, height: 140 }}>
        Drag bottom-right corner to resize me!
        <pre style={{ color: "#a3ff12", marginTop: 10 }}>{JSON.stringify(dimensions, null, 2)}</pre>
      </div>
    </div>
  );
}`,
  },
];

const FILTERS: DomainFilter[] = ["All", "AI", "Concurrency", "DOM", "State", "Experimental"];

function DomainIcon({ domain }: { domain: SandboxScenario["domain"] }) {
  switch (domain) {
    case "AI":
      return <Bot size={16} className="text-accent" />;
    case "Concurrency":
      return <Cpu size={16} className="text-accent" />;
    case "DOM":
      return <Layers size={16} className="text-accent" />;
    case "State":
      return <Database size={16} className="text-accent" />;
    case "Experimental":
      return <Sparkles size={16} className="text-accent" />;
  }
}

export default function SandboxStudio() {
  const [filter, setFilter] = useState<DomainFilter>("All");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const visibleScenarios =
    filter === "All" ? SCENARIOS : SCENARIOS.filter((s) => s.domain === filter);
  const activeScenario = SCENARIOS.find((s) => s.id === selectedId) ?? null;

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  // ── View 2: Dedicated Selected Scenario Studio (Interactive Demo + Live Code) ──
  if (activeScenario) {
    return (
      <div className="space-y-8">
        {/* Top Studio Navigation Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border border-white/10 bg-[#08080c] p-5 rounded-lg">
          <div className="flex items-start sm:items-center gap-4">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-white/15 bg-white/[0.03] text-xs font-mono text-zinc-200 hover:border-accent/50 hover:text-white cursor-pointer transition-colors shrink-0"
            >
              <ArrowLeft size={14} />
              All Options
            </button>
            <div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs uppercase tracking-wider text-accent font-semibold">
                  {activeScenario.domain}
                </span>
                <span className="text-zinc-600">/</span>
                <code className="font-mono text-sm font-bold text-white">
                  {activeScenario.hook}
                </code>
              </div>
              <p className="text-sm text-zinc-300 mt-0.5">{activeScenario.tagline}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => copyText("code", activeScenario.code)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-white/15 bg-black/60 text-xs font-mono text-zinc-200 hover:border-white/30 cursor-pointer"
            >
              {copiedKey === "code" ? <Check size={13} className="text-accent" /> : <Copy size={13} />}
              {copiedKey === "code" ? "Code Copied" : "Copy Code"}
            </button>

            <button
              type="button"
              onClick={() => copyText("shadcn", activeScenario.shadcnUrl)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-white/15 bg-black/60 text-xs font-mono text-zinc-200 hover:border-accent/50 cursor-pointer"
            >
              {copiedKey === "shadcn" ? <Check size={13} className="text-accent" /> : <Terminal size={13} />}
              {copiedKey === "shadcn" ? "CLI Copied" : "Shadcn Add"}
            </button>

            <Link
              href={activeScenario.docHref}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-accent text-black font-mono text-xs font-semibold hover:bg-accent/90 transition-colors"
            >
              Hook Docs
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        {/* Interactive Stress Widget (when scenario has a live browser stress view) */}
        {activeScenario.interactiveType === "stress-freeze" && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-accent">
              <Zap size={13} />
              <span>Interactive Browser Benchmark</span>
            </div>
            <StressLab />
          </div>
        )}

        {activeScenario.interactiveType === "stress-observers" && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-accent">
              <Activity size={13} />
              <span>Live 1,000-Node Observer Arena</span>
            </div>
            <LiveStressTest />
          </div>
        )}

        {activeScenario.interactiveType === "stress-lab" && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-accent">
              <Activity size={13} />
              <span>Interactive Twin-Tab &amp; Stress Lab</span>
            </div>
            <StressLab />
          </div>
        )}

        {/* Live Editable Code & Preview */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-zinc-300">
              <Code2 size={14} className="text-accent" />
              <span>Live Editable Code &amp; Preview (import from &quot;{activeScenario.importPath}&quot;)</span>
            </div>
          </div>
          <LivePlayground key={activeScenario.id} code={activeScenario.code} />
        </div>
      </div>
    );
  }

  // ── View 1: Route & Scenario Selector Hub ──
  return (
    <div className="space-y-8">
      {/* Domain Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const active = f === filter;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-md border font-mono text-xs transition-all cursor-pointer ${
                  active
                    ? "bg-accent text-black border-accent font-semibold"
                    : "bg-white/[0.02] text-zinc-300 border-white/10 hover:border-white/25 hover:text-white"
                }`}
              >
                {f}
              </button>
            );
          })}
        </div>

        <span className="font-mono text-xs text-zinc-400">
          {visibleScenarios.length} interactive playgrounds available
        </span>
      </div>

      {/* Selector Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {visibleScenarios.map((scenario) => (
          <div
            key={scenario.id}
            className="group flex flex-col justify-between border border-white/10 bg-[#08080c] hover:border-accent/50 rounded-lg p-6 transition-all"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-white/[0.04] border border-white/10">
                  <DomainIcon domain={scenario.domain} />
                  <span className="font-mono text-xs text-zinc-200">{scenario.domain}</span>
                </div>
                <span className="font-mono text-xs text-accent font-medium">
                  {scenario.highlight}
                </span>
              </div>

              <h2 className="text-lg font-bold text-white mb-1.5 group-hover:text-accent transition-colors">
                {scenario.title}
              </h2>
              <code className="inline-block font-mono text-xs text-zinc-400 mb-3">
                {scenario.hook} · &quot;{scenario.importPath}&quot;
              </code>
              <p className="text-sm text-zinc-300 leading-relaxed mb-6">
                {scenario.tagline}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/[0.06]">
              <button
                type="button"
                onClick={() => setSelectedId(scenario.id)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-accent text-black font-mono text-xs font-semibold hover:bg-accent/90 transition-colors cursor-pointer"
              >
                <Play size={12} fill="currentColor" />
                Launch Playground
              </button>

              <Link
                href={scenario.docHref}
                className="inline-flex items-center gap-1 font-mono text-xs text-zinc-400 hover:text-white transition-colors"
              >
                Docs
                <ArrowRight size={12} />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
