export type Role = "system" | "user" | "assistant";

export interface Message {
  role: Role;
  content: string;
}

export type ToolName =
  | "getWeather"
  | "calculateMath"
  | "getExchangeRate"
  | "generalChat";

export interface ToolArgs {
  city?: string;
  expression?: string;
  currencyCode?: string;
  fromCurrencyCode?: string;
  toCurrencyCode?: string;
  input?: string;
}

export interface ToolCall {
  tool: ToolName;
  args: ToolArgs;
}

export interface PlannerDecision {
  steps: ToolCall[];
}

export interface ToolExecutionResult {
  tool: ToolName;
  args: ToolArgs;
  text: string;
  numericValue?: number;
  data?: {
    city?: string;
    temperatureC?: number;
    description?: string;
    fromCurrencyCode?: string;
    toCurrencyCode?: string;
    rate?: number;
    expression?: string;
  };
}

export interface RouteDecision {
  strategy: "single" | "multi";
  steps: ToolCall[];
  results: ToolExecutionResult[];
  primaryTool: ToolName;
}

export interface LegacyRouteDecision {
  intent: ToolName;
  params: {
    city?: string;
    expression?: string;
    currencyCode?: string;
    fromCurrencyCode?: string;
    toCurrencyCode?: string;
  };
}
