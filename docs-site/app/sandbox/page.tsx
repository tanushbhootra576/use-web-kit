import SandboxStudio from "@/components/SandboxStudio";

export const metadata = {
  title: "Interactive Sandbox Hub — use-web-kit",
  description:
    "Choose any React 19 hook scenario — main-thread chunking, 1,000-node O(1) observers, WebMCP, Browser AI, or multi-tab sync — and launch its live playground and code.",
};

export default function SandboxPage() {
  return (
    <div className="max-w-[1400px] mx-auto px-6 lg:px-10 py-14 lg:py-20">
      <header className="mb-12">
        <span className="section-label mb-3 block">Interactive Route Studio</span>
        <h1 className="text-4xl md:text-6xl font-bold text-white mb-4 tracking-[-0.03em] leading-[1.02]">
          Pick a Hook. Launch the Lab.
        </h1>
        <p className="text-zinc-300 text-lg leading-relaxed max-w-2xl">
          Select any scenario across AI, Concurrency, DOM, State, or Experimental hooks to open an interactive browser benchmark, live editable code, and 1-click install commands.
        </p>
      </header>

      <SandboxStudio />
    </div>
  );
}
