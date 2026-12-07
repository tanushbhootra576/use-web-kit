export { useWebMCP } from "../ai/useWebMCP";
export type {
  WebMCPTool,
  UseWebMCPOptions,
  UseWebMCPReturn,
} from "../ai/useWebMCP";

export { useBrowserAI } from "../ai/useBrowserAI";
export type {
  BrowserAIAvailability,
  BrowserAIStatus,
  BrowserAIMessage,
  UseBrowserAIOptions,
  BrowserAIPromptOptions,
  UseBrowserAIReturn,
} from "../ai/useBrowserAI";

export { useTabLeader } from "../state/useTabLeader";
export type { UseTabLeaderOptions, UseTabLeaderReturn } from "../state/useTabLeader";

export { useSpeculationRules } from "./useSpeculationRules";
export type {
  SpeculationEagerness,
  SpeculationRule,
  SpeculationRulesConfig,
  UseSpeculationRulesOptions,
  UseSpeculationRulesReturn,
} from "./useSpeculationRules";

export { useLongAnimationFrames } from "./useLongAnimationFrames";
export type {
  LongAnimationFrameScript,
  LongAnimationFrameEntry,
  UseLongAnimationFramesOptions,
  UseLongAnimationFramesReturn,
} from "./useLongAnimationFrames";
