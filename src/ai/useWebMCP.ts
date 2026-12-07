import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

export interface WebMCPTool<TArgs = Record<string, unknown>, TResult = unknown> {
  /** Unique tool name exposed to browser AI agents via WebMCP. */
  name: string;
  /** Natural-language description of what the tool does. */
  description: string;
  /** JSON Schema describing the tool's input parameters. */
  inputSchema?: Record<string, unknown>;
  /** Handler invoked when an AI agent calls this tool. */
  execute: (args: TArgs, client?: unknown) => Promise<TResult> | TResult;
  /** Optional WebMCP tool annotations (e.g. readOnlyHint). */
  annotations?: Record<string, unknown>;
}

export interface UseWebMCPOptions {
  /** Whether the tool(s) should be registered. @default true */
  enabled?: boolean;
}

export interface UseWebMCPReturn {
  /** Whether `document.modelContext` or `navigator.modelContext` is supported. */
  isSupported: boolean;
  /** Whether the tool(s) are currently registered with the browser's modelContext. */
  isRegistered: boolean;
  /** Any registration/unregistration error encountered. */
  error: Error | null;
  /** Manually register the configured tool(s). */
  register: () => void;
  /** Manually unregister the configured tool(s). */
  unregister: () => void;
}

interface ModelContextLike {
  registerTool?: (tool: WebMCPTool<any, any>) => void;
  unregisterTool?: (name: string) => void;
  provideContext?: (context: { tools: WebMCPTool<any, any>[] }) => void;
  clearContext?: () => void;
}

const emptySubscribe = () => () => {};
const getServerSupported = () => false;

function getModelContext(): ModelContextLike | null {
  if (typeof document !== "undefined") {
    const docCtx = (document as unknown as { modelContext?: ModelContextLike }).modelContext;
    if (docCtx) return docCtx;
  }
  if (typeof navigator !== "undefined") {
    const navCtx = (navigator as unknown as { modelContext?: ModelContextLike }).modelContext;
    if (navCtx) return navCtx;
  }
  return null;
}

const getClientSupported = () => getModelContext() !== null;

/**
 * Declaratively registers one or more WebMCP tools on `document.modelContext`
 * (or `navigator.modelContext`) for browser-native AI agent interaction.
 * Automatically unregisters on unmount and keeps `execute` callbacks fresh
 * without re-registering on every render.
 */
export function useWebMCP<TArgs = Record<string, unknown>, TResult = unknown>(
  toolOrTools: WebMCPTool<TArgs, TResult> | WebMCPTool<TArgs, TResult>[],
  options: UseWebMCPOptions = {},
): UseWebMCPReturn {
  const { enabled = true } = options;

  const isSupported = useSyncExternalStore(
    emptySubscribe,
    getClientSupported,
    getServerSupported,
  );

  const [isRegistered, setIsRegistered] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const tools = Array.isArray(toolOrTools) ? toolOrTools : [toolOrTools];
  const toolsRef = useRef(tools);
  toolsRef.current = tools;

  // Stable key based on tool names, descriptions, and schemas so inline execute
  // functions don't trigger unregister/re-register thrashing.
  const structureKey = JSON.stringify(
    tools.map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: t.inputSchema,
      annotations: t.annotations,
    })),
  );

  const registeredNamesRef = useRef<string[]>([]);

  const unregister = useCallback(() => {
    const ctx = getModelContext();
    if (!ctx) {
      setIsRegistered(false);
      return;
    }

    try {
      if (typeof ctx.unregisterTool === "function") {
        for (const name of registeredNamesRef.current) {
          ctx.unregisterTool(name);
        }
      } else if (typeof ctx.clearContext === "function") {
        ctx.clearContext();
      }
      registeredNamesRef.current = [];
      setIsRegistered(false);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
    }
  }, []);

  const register = useCallback(() => {
    const ctx = getModelContext();
    if (!ctx) return;

    try {
      const currentTools = toolsRef.current;
      const wrappedTools = currentTools.map((tool, index) => ({
        name: tool.name,
        description: tool.description,
        ...(tool.inputSchema !== undefined ? { inputSchema: tool.inputSchema } : {}),
        ...(tool.annotations !== undefined ? { annotations: tool.annotations } : {}),
        execute: (args: TArgs, client?: unknown) => {
          const latest = toolsRef.current[index] ?? toolsRef.current.find((t) => t.name === tool.name);
          if (!latest) {
            throw new Error(`WebMCP tool "${tool.name}" is no longer available.`);
          }
          return latest.execute(args, client);
        },
      }));

      if (typeof ctx.registerTool === "function") {
        for (const t of wrappedTools) {
          ctx.registerTool(t);
        }
        registeredNamesRef.current = wrappedTools.map((t) => t.name);
      } else if (typeof ctx.provideContext === "function") {
        ctx.provideContext({ tools: wrappedTools as unknown as WebMCPTool[] });
        registeredNamesRef.current = wrappedTools.map((t) => t.name);
      }

      setError(null);
      setIsRegistered(true);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
      setIsRegistered(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled || !isSupported) {
      unregister();
      return;
    }

    register();
    return () => {
      unregister();
    };
  }, [enabled, isSupported, structureKey, register, unregister]);

  return {
    isSupported,
    isRegistered,
    error,
    register,
    unregister,
  };
}
