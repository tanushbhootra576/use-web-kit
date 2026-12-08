import InstallTerminal from "@/components/InstallTerminal";

export default function InstallationPage() {
  return (
    <div className="max-w-3xl mx-auto py-12">
      <h1 className="text-4xl font-semibold tracking-tight text-white mb-4">Installation</h1>
      <p className="text-zinc-400 text-lg mb-10 leading-relaxed">
        Integrate the infrastructure-grade React 19 performance toolkit into your project. Use your preferred package manager to get started.
      </p>

      <div className="mb-12">
        <InstallTerminal />
      </div>

      <div className="space-y-12">
        <section>
          <h2 className="text-2xl font-semibold tracking-tight text-white mb-4">Subpath Imports</h2>
          <p className="text-zinc-400 mb-4">
            Import everything from the root entry or load domain-specific bundles (including AI &amp; Experimental hooks):
          </p>
          <div className="p-4 rounded-lg bg-[#0a0a0c] border border-white/10 font-mono text-sm text-zinc-300 space-y-1">
            <div>import {"{"} useSmartIntersection {"}"} from &quot;use-web-kit/dom&quot;;</div>
            <div>import {"{"} useWebMCP, useBrowserAI {"}"} from &quot;use-web-kit/ai&quot;;</div>
            <div>import {"{"} useSpeculationRules, useLongAnimationFrames {"}"} from &quot;use-web-kit/experimental&quot;;</div>
            <div>import {"{"} useTabLeader, useHeavyStorage {"}"} from &quot;use-web-kit/state&quot;;</div>
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-semibold tracking-tight text-white mb-4">CLI Doctor &amp; Built-in MCP Server</h2>
          <p className="text-zinc-400 mb-4">
            Audit your React/Next.js codebase for O(N) observers, unbatched scroll listeners, and SSR storage bugs — or connect AI coding agents directly:
          </p>
          <div className="p-4 rounded-lg bg-[#0a0a0c] border border-white/10 font-mono text-sm text-zinc-300 space-y-1">
            <div>npx use-web-kit doctor --ci --sarif</div>
            <div>npx use-web-kit mcp</div>
            <div>npx use-web-kit list</div>
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-semibold tracking-tight text-white mb-4">Shadcn Copy-Paste Registry &amp; llms.txt</h2>
          <p className="text-zinc-400 mb-4">
            Prefer zero package dependencies? Copy individual hooks directly via the shadcn registry or point Cursor/Claude Code at <code className="text-accent">/llms.txt</code>:
          </p>
          <div className="p-4 rounded-lg bg-[#0a0a0c] border border-white/10 font-mono text-sm text-zinc-300 space-y-1">
            <div>npx shadcn@latest add https://tanushbhootra576.github.io/use-web-kit/r/use-smart-intersection.json</div>
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-semibold tracking-tight text-white mb-4">Requirements</h2>
          <ul className="list-disc pl-5 space-y-2 text-zinc-400">
            <li>React 19 or later</li>
            <li>TypeScript 5.0 or later (recommended)</li>
            <li>Node.js 18 or later</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold tracking-tight text-white mb-4">Manual Setup</h2>
          <p className="text-zinc-400 mb-4">
            If you are not using a standard package manager or need to configure a monorepo, ensure the peer dependencies are properly hoisted:
          </p>
          <div className="p-4 rounded-lg bg-[#0a0a0c] border border-white/10 font-mono text-sm text-zinc-300">
            "peerDependencies": {"{"}
            <br />
            &nbsp;&nbsp;"react": "^19.0.0"
            <br />
            {"}"}
          </div>
        </section>
      </div>
    </div>
  );
}
