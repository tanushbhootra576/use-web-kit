
import StressLab from "@/components/StressLab";

export const metadata = {
  title: "Browser Stress Lab & Sandbox — use-web-kit",
  description:
    "Test main-thread chunking, 1,000-node O(1) IntersectionObservers, multi-tab leader election, and live Sandpack code in your browser.",
};

export default function PlaygroundPage() {
  return (
    <div className="w-full not-prose">
      <header className="mb-10">
        <span className="section-label mb-3 block">Interactive Browser Lab</span>
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-[-0.03em] leading-[1.05]">
          Stress Lab &amp; Live Sandbox
        </h1>
        <p className="text-zinc-300 text-base lg:text-lg leading-relaxed font-normal max-w-2xl">
          Benchmark main-thread yielding, 1,000-node O(1) observers, multi-tab leader election, or edit live React 19 code directly in your browser.
        </p>
      </header>

      <StressLab />
    </div>
  );
}
