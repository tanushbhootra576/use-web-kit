import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(__dirname, "..");
const BIN_PATH = path.join(ROOT, "bin", "init.js");

describe("use-web-kit CLI", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "uwk-cli-"));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("doctor --json detects new MutationObserver, useEffect + ref.current, and unpaused setInterval", () => {
    fs.writeFileSync(
      path.join(tmpDir, "Sample.tsx"),
      [
        'import { useEffect, useRef } from "react";',
        "export function Sample() {",
        "  const ref = useRef<HTMLDivElement>(null);",
        "  useEffect(() => {",
        "    if (ref.current) {",
        "      const mo = new MutationObserver(() => {});",
        "      mo.observe(ref.current, { childList: true });",
        "    }",
        "  }, []);",
        "  setInterval(() => {}, 1000);",
        "  return <div ref={ref} />;",
        "}",
      ].join("\n"),
      "utf8",
    );

    const out = execFileSync(process.execPath, [BIN_PATH, "doctor", tmpDir, "--json"], {
      encoding: "utf8",
    });
    const parsed = JSON.parse(out);
    const rules = parsed.findings.map((f: { rule: string }) => f.rule);

    expect(parsed.filesScanned).toBe(1);
    expect(rules).toContain("O(N) MutationObserver");
    expect(rules).toContain("Unpaused setInterval");
    expect(rules).toContain("useEffect + ref.current");
  });

  it("doctor --sarif outputs valid SARIF 2.1.0", () => {
    fs.writeFileSync(
      path.join(tmpDir, "Poll.ts"),
      "export const id = setInterval(() => {}, 500);\n",
      "utf8",
    );

    const out = execFileSync(process.execPath, [BIN_PATH, "doctor", tmpDir, "--sarif"], {
      encoding: "utf8",
    });
    const sarif = JSON.parse(out);

    expect(sarif.version).toBe("2.1.0");
    expect(sarif.runs[0].tool.driver.name).toBe("use-web-kit doctor");
    expect(sarif.runs[0].results.length).toBeGreaterThanOrEqual(1);
    expect(sarif.runs[0].results[0].ruleId).toBe("Unpaused setInterval");
  });

  it("doctor --ci exits 1 when findings exist and 0 when clean", () => {
    fs.writeFileSync(path.join(tmpDir, "Clean.ts"), "export const x = 1;\n", "utf8");
    const okOut = execFileSync(process.execPath, [BIN_PATH, "doctor", tmpDir, "--ci", "--json"], {
      encoding: "utf8",
    });
    expect(JSON.parse(okOut).findingsCount).toBe(0);

    fs.writeFileSync(
      path.join(tmpDir, "Dirty.ts"),
      "export const id = setInterval(() => {}, 1000);\n",
      "utf8",
    );
    expect(() =>
      execFileSync(process.execPath, [BIN_PATH, "doctor", tmpDir, "--ci"], {
        encoding: "utf8",
      }),
    ).toThrow();
  });

  it("mcp server responds to initialize, tools/list, and tools/call over stdio", () => {
    const input = [
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
      JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
      JSON.stringify({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: { name: "get_hook_info", arguments: { name: "useWebMCP" } },
      }),
      JSON.stringify({
        jsonrpc: "2.0",
        id: 4,
        method: "tools/call",
        params: { name: "get_hook_info", arguments: { name: "useActionPipeline" } },
      }),
    ].join("\n") + "\n";

    const out = execFileSync(process.execPath, [BIN_PATH, "mcp"], {
      input,
      encoding: "utf8",
    });

    const lines = out.trim().split(/\r?\n/).map((l) => JSON.parse(l));
    expect(lines).toHaveLength(4);
    expect(lines[0].result.serverInfo.name).toBe("use-web-kit");
    expect(lines[1].result.tools.map((t: { name: string }) => t.name)).toEqual([
      "list_hooks",
      "get_hook_info",
      "run_doctor",
    ]);
    expect(lines[2].result.content[0].text).toContain('import { useWebMCP } from "use-web-kit/ai"');
    expect(lines[3].result.content[0].text).toContain('import { useActionPipeline } from "use-web-kit/pipelines"');
  });
});
