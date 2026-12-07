const fs = require('fs');
const path = require('path');
const readline = require('readline');

const PKG_PATH = path.resolve(__dirname, '..', 'package.json');
const PKG = JSON.parse(fs.readFileSync(PKG_PATH, 'utf8'));

function createMcpServer({ catalog, scanDirectory }) {
  const TOOLS = [
    {
      name: 'list_hooks',
      description: 'List all use-web-kit React 19 hooks grouped by domain and subpath export.',
      inputSchema: {
        type: 'object',
        properties: {
          domain: {
            type: 'string',
            description: 'Optional domain filter (e.g. "AI", "DOM", "State", "Concurrency", "BOM", "Pipelines", "Experimental").'
          }
        }
      }
    },
    {
      name: 'get_hook_info',
      description: 'Get import path, TypeScript source or declaration, and usage details for a specific use-web-kit hook.',
      inputSchema: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            description: 'Hook name, e.g. "useWebMCP", "useBrowserAI", "useSmartIntersection".'
          }
        },
        required: ['name']
      }
    },
    {
      name: 'run_doctor',
      description: 'Scan a React/Next.js directory for O(N) observers, unpaused intervals, SSR storage bugs, and useEffect + ref.current anti-patterns.',
      inputSchema: {
        type: 'object',
        properties: {
          dir: {
            type: 'string',
            description: 'Directory to scan (defaults to current working directory).'
          }
        }
      }
    }
  ];

  const DOMAIN_SUBPATHS = {
    'DOM Engine': 'use-web-kit/dom',
    'Concurrency Engine': 'use-web-kit/concurrency',
    'State & Storage': 'use-web-kit/state',
    'Network & BOM': 'use-web-kit/bom',
    'Pipelines': 'use-web-kit/pipelines',
    'AI & WebMCP': 'use-web-kit/ai',
    'Experimental': 'use-web-kit/experimental'
  };

  const HOOK_FILE_ALIASES = {
    useDebouncedCallback: 'useDebounce',
    useThrottledCallback: 'useThrottle',
    useActionPipeline: 'useEventPipeline',
    useLockBodyScrollImperative: 'useLockBodyScroll'
  };

  function getSubpathForHook(hookName) {
    for (const [domain, hooks] of Object.entries(catalog)) {
      if (hooks.includes(hookName)) {
        return { domain, subpath: DOMAIN_SUBPATHS[domain] || 'use-web-kit' };
      }
    }
    return null;
  }

  function findHookSource(hookName) {
    const fileBase = HOOK_FILE_ALIASES[hookName] || hookName;
    const srcRoot = path.resolve(__dirname, '..', 'src');
    if (fs.existsSync(srcRoot)) {
      const domains = ['ai', 'bom', 'concurrency', 'dom', 'experimental', 'pipelines', 'state'];
      for (const d of domains) {
        const candidate = path.join(srcRoot, d, `${fileBase}.ts`);
        if (fs.existsSync(candidate)) {
          return {
            subpath: `use-web-kit/${d}`,
            path: `src/${d}/${fileBase}.ts`,
            source: fs.readFileSync(candidate, 'utf8')
          };
        }
      }
    }
    const info = getSubpathForHook(hookName);
    if (info && info.subpath.startsWith('use-web-kit/')) {
      const slug = info.subpath.slice('use-web-kit/'.length);
      const dtsPath = path.resolve(__dirname, '..', 'dist', `${slug}.d.mts`);
      if (fs.existsSync(dtsPath)) {
        return {
          subpath: info.subpath,
          path: `dist/${slug}.d.mts`,
          source: fs.readFileSync(dtsPath, 'utf8')
        };
      }
    }
    return null;
  }

  function handleToolCall(name, args = {}) {
    if (name === 'list_hooks') {
      const filter = typeof args.domain === 'string' ? args.domain.toLowerCase() : '';
      const filtered = filter
        ? Object.fromEntries(
            Object.entries(catalog).filter(([k]) => k.toLowerCase().includes(filter))
          )
        : catalog;
      return {
        content: [{ type: 'text', text: JSON.stringify(filtered, null, 2) }]
      };
    }

    if (name === 'get_hook_info') {
      const hookName = typeof args.name === 'string' ? args.name.trim() : '';
      if (!hookName) {
        return {
          isError: true,
          content: [{ type: 'text', text: 'Missing required argument: name' }]
        };
      }
      const found = findHookSource(hookName);
      if (found) {
        return {
          content: [
            {
              type: 'text',
              text: `Import: import { ${hookName} } from "${found.subpath}";\nFile: ${found.path}\n\n${found.source}`
            }
          ]
        };
      }
      // Fallback: check catalog membership
      const catalogMatch = getSubpathForHook(hookName);
      if (catalogMatch) {
        return {
          content: [
            {
              type: 'text',
              text: `Hook: ${hookName}\nDomain: ${catalogMatch.domain}\nImport: import { ${hookName} } from "${catalogMatch.subpath}";`
            }
          ]
        };
      }
      return {
        isError: true,
        content: [{ type: 'text', text: `Unknown hook: ${hookName}` }]
      };
    }

    if (name === 'run_doctor') {
      const targetDir = typeof args.dir === 'string' && args.dir ? args.dir : '.';
      const result = scanDirectory(targetDir);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
      };
    }

    return {
      isError: true,
      content: [{ type: 'text', text: `Unknown tool: ${name}` }]
    };
  }

  function handleMessage(msg) {
    if (!msg || typeof msg !== 'object') return null;
    const { id, method, params } = msg;

    // Notifications (no id) do not receive responses
    if (id === undefined || id === null) {
      return null;
    }

    if (method === 'initialize') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'use-web-kit', version: PKG.version }
        }
      };
    }

    if (method === 'ping') {
      return { jsonrpc: '2.0', id, result: {} };
    }

    if (method === 'tools/list') {
      return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
    }

    if (method === 'tools/call') {
      const toolName = params && params.name;
      const toolArgs = (params && params.arguments) || {};
      return {
        jsonrpc: '2.0',
        id,
        result: handleToolCall(toolName, toolArgs)
      };
    }

    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` }
    };
  }

  function startStdio() {
    const rl = readline.createInterface({
      input: process.stdin,
      crlfDelay: Infinity
    });

    rl.on('line', (line) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      try {
        const msg = JSON.parse(trimmed);
        const response = handleMessage(msg);
        if (response) {
          process.stdout.write(JSON.stringify(response) + '\n');
        }
      } catch (err) {
        process.stdout.write(
          JSON.stringify({
            jsonrpc: '2.0',
            id: null,
            error: { code: -32700, message: 'Parse error' }
          }) + '\n'
        );
      }
    });

    rl.on('close', () => {
      process.exit(0);
    });
  }

  return { handleMessage, startStdio };
}

module.exports = { createMcpServer };
