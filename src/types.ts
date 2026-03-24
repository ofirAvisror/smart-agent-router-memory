export type Role = "system" | "user" | "assistant";

export interface Message {
  role: Role;
  content: string;
}

export type RouterIntent =
  | "getWeather"
  | "calculateMath"
  | "getExchangeRate"
  | "generalChat";

export interface RouteDecision {
  intent: RouterIntent;
  params: {
    city?: string;
    expression?: string;
    currencyCode?: string;
    fromCurrencyCode?: string;
    toCurrencyCode?: string;
  };
}
