import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC_DIR = path.join(ROOT, "src");
const PUBLIC_DIR = path.join(ROOT, "docs-site", "public");
const R_DIR = path.join(PUBLIC_DIR, "r");

fs.mkdirSync(R_DIR, { recursive: true });

const DOMAINS = [
  { dir: "bom", subpath: "use-web-kit/bom", label: "BOM (Browser Object Model)" },
  { dir: "dom", subpath: "use-web-kit/dom", label: "DOM & Rendering" },
  { dir: "concurrency", subpath: "use-web-kit/concurrency", label: "Concurrency & Offloading" },
  { dir: "state", subpath: "use-web-kit/state", label: "State & Storage" },
  { dir: "pipelines", subpath: "use-web-kit/pipelines", label: "Pipelines & Events" },
  { dir: "ai", subpath: "use-web-kit/ai", label: "AI & WebMCP" },
  { dir: "experimental", subpath: "use-web-kit/experimental", label: "Experimental & Bleeding-Edge" },
];

function extractJsDoc(content, hookName) {
  const fnPattern = hookName
    ? new RegExp(`\\/\\*\\*((?:(?!\\*\\/)[\\s\\S])*)\\*\\/\\s*export\\s+(?:async\\s+)?function\\s+${hookName}\\b`)
    : /\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export\s+(?:async\s+)?function\s+\w+/;
  const match = content.match(fnPattern);
  if (!match) return "";
  const cleaned = match[1]
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*\*\s?/, "").trim())
    .filter((line) => line && !line.startsWith("@param") && !line.startsWith("@returns") && !line.startsWith("@see") && !line.startsWith("@example") && !line.startsWith("```"))
    .map((line) => line.replace(/^@(?:description|fileoverview)\s*/, ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  const cutoff = cleaned.search(/\s@(?:example|param|returns|see)\b/);
  const summary = cutoff > 0 ? cleaned.slice(0, cutoff).trim() : cleaned;
  return summary.length > 280 ? `${summary.slice(0, 277).trimEnd()}...` : summary;
}

function extractExports(content) {
  const names = [];
  const fnMatches = content.matchAll(/export\s+(?:async\s+)?function\s+(\w+)/g);
  for (const m of fnMatches) names.push(m[1]);
  return names;
}

const hooks = [];

for (const domain of DOMAINS) {
  const dirPath = path.join(SRC_DIR, domain.dir);
  if (!fs.existsSync(dirPath)) continue;

  const files = fs
    .readdirSync(dirPath)
    .filter((f) => f.endsWith(".ts") && f !== "index.ts" && !f.endsWith(".d.ts"))
    .sort();

  for (const file of files) {
    const fullPath = path.join(dirPath, file);
    const content = fs.readFileSync(fullPath, "utf8");
    const hookName = file.replace(/\.ts$/, "");
    const description =
      extractJsDoc(content, hookName) || `${hookName} hook from ${domain.subpath}.`;
    const exportedFns = extractExports(content);

    hooks.push({
      name: hookName,
      domain: domain.label,
      subpath: domain.subpath,
      sourcePath: `src/${domain.dir}/${file}`,
      exportedFns,
      description,
      content,
    });
  }
}

// 1. Generate llms.txt
const llmsLines = [
  "# use-web-kit",
  "",
  "> Zero-cost React 19 performance toolkit: global observer singletons, RAF-batched updates, hydration-safe storage, Web Workers, WebMCP, and Browser AI hooks without external dependencies.",
  "",
  "## Installation",
  "",
  "```bash",
  "npm install use-web-kit",
  "```",
  "",
  "## Subpath Exports",
  "",
  "- `use-web-kit` — Core bundle (BOM, DOM, Concurrency, State, Pipelines)",
  "- `use-web-kit/bom` — Network, Page Lifecycle, Permissions, Adaptive Performance, Clipboard, Body Scroll Lock, Window Size",
  "- `use-web-kit/dom` — Smart Intersection, Element Dimensions, Intent Observer, Scroll Progress, Infinite Scroll, Media Controls, View Transitions, Keyboard Shortcuts",
  "- `use-web-kit/concurrency` — Worker Pool, Shared Worker Pool, Chunked Tasks, Idle Queue, Adaptive Polling, AI Stream, Debounce, Throttle",
  "- `use-web-kit/state` — Debounced Storage, Storage, Broadcast State, Heavy Storage (OPFS + Web Locks), Tab Leader, Optimistic Queue",
  "- `use-web-kit/pipelines` — Event Pipeline, Action Pipeline",
  "- `use-web-kit/ai` — WebMCP (`useWebMCP`), Built-in Prompt API (`useBrowserAI`)",
  "- `use-web-kit/experimental` — `useWebMCP`, `useBrowserAI`, `useTabLeader`, `useSpeculationRules`, `useLongAnimationFrames`",
  "",
  "## CLI & AI Tooling",
  "",
  "- `npx use-web-kit doctor [dir] [--ci] [--json] [--sarif]` — Static analyzer for O(N) observers, unbatched listeners, SSR storage bugs, and Effect-ref anti-patterns",
  "- `npx use-web-kit mcp` — Built-in stdio MCP server exposing hook catalog, docs, and doctor diagnostics",
  "- `npx use-web-kit list` — List all hooks by domain",
  "",
  "## Hooks Catalog",
  "",
];

for (const h of hooks) {
  llmsLines.push(`- [${h.name}](https://tanushbhootra576.github.io/use-web-kit/docs/hooks/${h.name}) (\`${h.subpath}\`): ${h.description}`);
}

llmsLines.push("");
llmsLines.push("## Full Reference");
llmsLines.push("");
llmsLines.push("- [llms-full.txt](/llms-full.txt) — Complete API signatures, source code, and registry index");
llmsLines.push("- [registry.json](/registry.json) — Shadcn-compatible hook registry");
llmsLines.push("");

fs.writeFileSync(path.join(PUBLIC_DIR, "llms.txt"), llmsLines.join("\n"), "utf8");

// 2. Generate llms-full.txt
const fullLines = [
  "# use-web-kit — Complete AI Reference (llms-full.txt)",
  "",
  "> Zero-dependency React 19 performance hooks. Use subpath imports (`use-web-kit/ai`, `use-web-kit/experimental`, etc.) for optimal tree-shaking.",
  "",
];

for (const h of hooks) {
  fullLines.push(`## ${h.name}`);
  fullLines.push("");
  fullLines.push(`- **Import:** \`import { ${h.exportedFns.join(", ") || h.name} } from "${h.subpath}";\``);
  fullLines.push(`- **Domain:** ${h.domain}`);
  fullLines.push(`- **Source:** \`${h.sourcePath}\``);
  fullLines.push(`- **Description:** ${h.description}`);
  fullLines.push("");
  fullLines.push("```ts");
  fullLines.push(h.content.trimEnd());
  fullLines.push("```");
  fullLines.push("");
}

fs.writeFileSync(path.join(PUBLIC_DIR, "llms-full.txt"), fullLines.join("\n"), "utf8");

// 3. Generate Shadcn-compatible registry.json and r/<hook>.json
const coreTypesContent = fs.readFileSync(path.join(SRC_DIR, "core", "types.ts"), "utf8");

const registryItems = [];

for (const h of hooks) {
  const kebabName = h.name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
  const usesCoreTypes = h.content.includes("../core/types");
  const files = [
    {
      path: `hooks/${h.name}.ts`,
      type: "registry:hook",
      content: h.content,
    },
  ];

  if (usesCoreTypes) {
    files.push({
      path: "core/types.ts",
      type: "registry:lib",
      content: coreTypesContent,
    });
  }

  const itemSummary = {
    name: kebabName,
    type: "registry:hook",
    title: h.name,
    description: h.description,
    dependencies: [],
    files: files.map((f) => ({ path: f.path, type: f.type })),
  };
  registryItems.push(itemSummary);

  const itemFull = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: kebabName,
    type: "registry:hook",
    title: h.name,
    description: h.description,
    dependencies: [],
    files,
  };

  fs.writeFileSync(
    path.join(R_DIR, `${kebabName}.json`),
    JSON.stringify(itemFull, null, 2) + "\n",
    "utf8",
  );
  // Also write camelCase alias (e.g. useWebMCP.json) for convenience
  if (kebabName !== h.name) {
    fs.writeFileSync(
      path.join(R_DIR, `${h.name}.json`),
      JSON.stringify(itemFull, null, 2) + "\n",
      "utf8",
    );
  }
}

const registryJson = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: "use-web-kit",
  homepage: "https://tanushbhootra576.github.io/use-web-kit",
  items: registryItems,
};

fs.writeFileSync(
  path.join(PUBLIC_DIR, "registry.json"),
  JSON.stringify(registryJson, null, 2) + "\n",
  "utf8",
);

console.log(`Generated llms.txt, llms-full.txt, registry.json, and ${hooks.length} registry items.`);
