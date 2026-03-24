import OpenAI from "openai";
import { CLASSIFIER_SYSTEM_PROMPT } from "./prompts/classifier";
import { generalChat } from "./services/chat";
import { getExchangeRate } from "./services/exchange";
import { calculateMath } from "./services/math";
import { getWeather } from "./services/weather";
import type { Message, RouteDecision, RouterIntent } from "./types";

const classifierClient = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

function isValidIntent(intent: string): intent is RouterIntent {
  return (
    intent === "getWeather" ||
    intent === "calculateMath" ||
    intent === "getExchangeRate" ||
    intent === "generalChat"
  );
}

export async function classifyIntent(userInput: string): Promise<RouteDecision> {
  if (!process.env.OPENAI_API_KEY) {
    return { intent: "generalChat", params: {} };
  }

  try {
    const response = await classifierClient.responses.create({
      model: "gpt-4.1-mini",
      input: [
        { role: "system", content: CLASSIFIER_SYSTEM_PROMPT },
        { role: "user", content: userInput }
      ],
      text: {
        format: {
          type: "json_object"
        }
      }
    });

    const raw = response.output_text?.trim() ?? "{}";
    const parsed = JSON.parse(raw) as RouteDecision;
    const intent = parsed?.intent;
    if (!intent || !isValidIntent(intent)) {
      return { intent: "generalChat", params: {} };
    }
    return {
      intent,
      params: parsed.params ?? {}
    };
  } catch {
    return { intent: "generalChat", params: {} };
  }
}

export async function routeRequest(
  userInput: string,
  history: Message[]
): Promise<{ answer: string; decision: RouteDecision }> {
  const decision = await classifyIntent(userInput);

  switch (decision.intent) {
    case "getWeather": {
      const city = decision.params.city ?? "";
      return { answer: await getWeather(city), decision };
    }
    case "calculateMath": {
      const expression = decision.params.expression ?? "";
      return { answer: calculateMath(expression), decision };
    }
    case "getExchangeRate": {
      const fromCurrencyCode =
        decision.params.fromCurrencyCode ?? decision.params.currencyCode ?? "";
      const toCurrencyCode = decision.params.toCurrencyCode;
      return { answer: getExchangeRate(fromCurrencyCode, toCurrencyCode), decision };
    }
    default:
      return { answer: await generalChat(history, userInput), decision };
  }
}
