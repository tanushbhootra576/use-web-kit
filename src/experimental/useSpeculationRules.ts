import { useEffect, useState, useSyncExternalStore } from "react";

export type SpeculationEagerness = "immediate" | "eager" | "moderate" | "conservative";

export interface SpeculationRule {
  source?: "list" | "document";
  urls?: string[];
  where?: Record<string, unknown>;
  eagerness?: SpeculationEagerness;
  referrer_policy?: string;
  requires?: string[];
  expects_no_vary_search?: string;
}

export interface SpeculationRulesConfig {
  prerender?: SpeculationRule[];
  prefetch?: SpeculationRule[];
}

export interface UseSpeculationRulesOptions {
  /** Whether to inject the `<script type="speculationrules">` tag. @default true */
  enabled?: boolean;
}

export interface UseSpeculationRulesReturn {
  /** Whether the browser supports Speculation Rules (`HTMLScriptElement.supports("speculationrules")`). */
  isSupported: boolean;
  /** Whether the speculation rules script tag is currently mounted in `document.head`. */
  isActive: boolean;
}

const emptySubscribe = () => () => {};
const getServerSupported = () => false;
const getClientSupported = () => {
  if (typeof HTMLScriptElement === "undefined") return false;
  const supports = (HTMLScriptElement as unknown as { supports?: (type: string) => boolean }).supports;
  return typeof supports === "function" && supports("speculationrules");
};

/**
 * Declaratively injects a `<script type="speculationrules">` tag into `document.head`
 * for zero-latency prerendering and prefetching, and removes it on unmount or when
 * rules change.
 */
export function useSpeculationRules(
  rules: SpeculationRulesConfig,
  options: UseSpeculationRulesOptions = {},
): UseSpeculationRulesReturn {
  const { enabled = true } = options;

  const isSupported = useSyncExternalStore(
    emptySubscribe,
    getClientSupported,
    getServerSupported,
  );

  const [isActive, setIsActive] = useState(false);

  const serialized = JSON.stringify(rules);
  const hasRules =
    Boolean(rules.prerender && rules.prerender.length > 0) ||
    Boolean(rules.prefetch && rules.prefetch.length > 0);

  useEffect(() => {
    if (
      !enabled ||
      !isSupported ||
      !hasRules ||
      typeof document === "undefined" ||
      !document.head
    ) {
      setIsActive(false);
      return;
    }

    const script = document.createElement("script");
    script.type = "speculationrules";
    script.textContent = serialized;
    document.head.appendChild(script);
    setIsActive(true);

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
      setIsActive(false);
    };
  }, [enabled, isSupported, hasRules, serialized]);

  return {
    isSupported,
    isActive,
  };
}
