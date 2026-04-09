import OpenAI from "openai";
import { CLASSIFIER_SYSTEM_PROMPT } from "./prompts/classifier";
import { generalChat } from "./services/chat";
import { getExchangeRate, getExchangeRateSnapshot } from "./services/exchange";
import { calculateMath, calculateMathValue } from "./services/math";
import { getWeather, getWeatherSnapshot } from "./services/weather";
import type {
  Message,
  PlannerDecision,
  RouteDecision,
  ToolArgs,
  ToolCall,
  ToolExecutionResult,
  ToolName
} from "./types";

const plannerClient = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

function isValidToolName(tool: string): tool is ToolName {
  return (
    tool === "getWeather" ||
    tool === "calculateMath" ||
    tool === "getExchangeRate" ||
    tool === "generalChat"
  );
}

function normalizeToolCall(step: ToolCall | undefined): ToolCall | null {
  if (!step || !isValidToolName(step.tool)) {
    return null;
  }
  return {
    tool: step.tool,
    args: step.args ?? {}
  };
}

function fallbackPlan(userInput: string): PlannerDecision {
  return { steps: [{ tool: "generalChat", args: { input: userInput } }] };
}

function detectAmountCurrencyConversion(
  userInput: string
): { amount: number; fromCurrencyCode: string; toCurrencyCode: string } | null {
  const text = userInput.trim();
  const lower = text.toLowerCase();

  const amountMatch = lower.match(/(\d+(?:\.\d+)?)/);
  if (!amountMatch) return null;

  const amount = Number(amountMatch[1]);
  if (Number.isNaN(amount)) return null;

  const toCode = (raw: string): string | null => {
    if (/usd|dollar|דולר/.test(raw)) return "USD";
    if (/eur|euro|יורו|אירו/.test(raw)) return "EUR";
    if (/gbp|pound|פאונד|ליש["']?ט/.test(raw)) return "GBP";
    if (/ils|nis|שקל|שח|ש["']?ח/.test(raw)) return "ILS";
    return null;
  };

  const from = toCode(text);
  if (!from) return null;

  // Try to infer target currency from explicit "to/in" phrasing first.
  const targetByPhrase =
    text.match(/(?:ל|ב|to|in)\s*(USD|EUR|GBP|ILS|dollar|euro|pound|שקל|דולר|יורו|אירו|פאונד|ש["']?ח)/i)?.[1] ??
    "";
  const targetFromPhraseCode = toCode(targetByPhrase);

  if (targetFromPhraseCode && targetFromPhraseCode !== from) {
    return { amount, fromCurrencyCode: from, toCurrencyCode: targetFromPhraseCode };
  }

  // Fallback: detect another currency mention different from the source.
  const candidates = ["USD", "EUR", "GBP", "ILS"] as const;
  for (const candidate of candidates) {
    if (candidate === from) continue;
    if (new RegExp(candidate, "i").test(text)) {
      return { amount, fromCurrencyCode: from, toCurrencyCode: candidate };
    }
  }

  const secondaryMatches: Array<[RegExp, string]> = [
    [/(dollar|דולר)/i, "USD"],
    [/(euro|יורו|אירו)/i, "EUR"],
    [/(pound|פאונד|ליש["']?ט)/i, "GBP"],
    [/(שקל|שח|ש["']?ח)/i, "ILS"]
  ];
  for (const [re, code] of secondaryMatches) {
    if (code !== from && re.test(text)) {
      return { amount, fromCurrencyCode: from, toCurrencyCode: code };
    }
  }

  return null;
}

function enforceAmountConversionMultiStep(
  userInput: string,
  plan: PlannerDecision
): PlannerDecision {
  const conversion = detectAmountCurrencyConversion(userInput);
  if (!conversion) return plan;

  const hasExchange = plan.steps.some((step) => step.tool === "getExchangeRate");
  if (!hasExchange) return plan;

  const alreadyMultiMath = plan.steps.some((step) => step.tool === "calculateMath");
  if (alreadyMultiMath) return plan;

  return {
    steps: [
      {
        tool: "getExchangeRate",
        args: {
          fromCurrencyCode: conversion.fromCurrencyCode,
          toCurrencyCode: conversion.toCurrencyCode
        }
      },
      {
        tool: "calculateMath",
        args: {
          expression: `${conversion.amount} * {{step1.data.rate}}`
        }
      }
    ]
  };
}

export async function buildPlan(userInput: string, history: Message[]): Promise<PlannerDecision> {
  if (!process.env.OPENAI_API_KEY) {
    return fallbackPlan(userInput);
  }

  try {
    const response = await plannerClient.responses.create({
      model: "gpt-4.1-mini",
      input: [
        { role: "system", content: CLASSIFIER_SYSTEM_PROMPT },
        ...history.map((m) => ({ role: m.role, content: m.content })),
        { role: "user", content: userInput }
      ],
      text: {
        format: {
          type: "json_object"
        }
      }
    });

    const raw = response.output_text?.trim() ?? "{}";
    const parsed = JSON.parse(raw) as PlannerDecision;
    const steps = Array.isArray(parsed?.steps)
      ? parsed.steps.map((step) => normalizeToolCall(step)).filter((step) => step !== null)
      : [];

    if (steps.length === 0) {
      return fallbackPlan(userInput);
    }

    return enforceAmountConversionMultiStep(userInput, { steps });
  } catch {
    return fallbackPlan(userInput);
  }
}

function resolveTemplateValue(input: string, stepResults: ToolExecutionResult[]): string {
  return input.replace(/\{\{([^}]+)\}\}/g, (_, token: string) => {
    const key = token.trim();
    if (key === "lastNumeric") {
      const numeric = [...stepResults].reverse().find((r) => typeof r.numericValue === "number");
      return numeric ? String(numeric.numericValue) : "";
    }

    const match = key.match(/^step(\d+)\.(numericValue|data\.rate|data\.temperatureC)$/);
    if (!match) return "";

    const index = Number(match[1]) - 1;
    const result = stepResults[index];
    if (!result) return "";

    if (match[2] === "numericValue") return String(result.numericValue ?? "");
    if (match[2] === "data.rate") return String(result.data?.rate ?? "");
    return String(result.data?.temperatureC ?? "");
  });
}

function resolveArgs(args: ToolArgs, stepResults: ToolExecutionResult[]): ToolArgs {
  const resolved: ToolArgs = {};
  for (const [key, value] of Object.entries(args)) {
    if (typeof value === "string") {
      resolved[key as keyof ToolArgs] = resolveTemplateValue(value, stepResults);
    }
  }
  return resolved;
}

async function executeToolCall(
  step: ToolCall,
  stepResults: ToolExecutionResult[],
  userInput: string,
  history: Message[]
): Promise<ToolExecutionResult> {
  const args = resolveArgs(step.args ?? {}, stepResults);

  switch (step.tool) {
    case "getWeather": {
      const city = args.city ?? "";
      try {
        const snapshot = await getWeatherSnapshot(city);
        return {
          tool: "getWeather",
          args,
          text: `${snapshot.city}: ${snapshot.temperatureC} מעלות, ${snapshot.description}.`,
          numericValue: snapshot.temperatureC,
          data: {
            city: snapshot.city,
            temperatureC: snapshot.temperatureC,
            description: snapshot.description
          }
        };
      } catch {
        return { tool: "getWeather", args, text: await getWeather(city) };
      }
    }
    case "calculateMath": {
      const expression = args.expression ?? "";
      try {
        const value = calculateMathValue(expression);
        return {
          tool: "calculateMath",
          args,
          text: `תוצאת החישוב היא: ${value}`,
          numericValue: value,
          data: { expression }
        };
      } catch {
        return { tool: "calculateMath", args, text: calculateMath(expression) };
      }
    }
    case "getExchangeRate": {
      const fromCurrencyCode = args.fromCurrencyCode ?? args.currencyCode ?? "";
      const toCurrencyCode = args.toCurrencyCode;
      try {
        const snapshot = await getExchangeRateSnapshot(fromCurrencyCode, toCurrencyCode);
        return {
          tool: "getExchangeRate",
          args,
          text: `שער ההמרה מ-${snapshot.fromCurrencyCode} ל-${snapshot.toCurrencyCode} הוא ${snapshot.rate}.`,
          numericValue: snapshot.rate,
          data: {
            fromCurrencyCode: snapshot.fromCurrencyCode,
            toCurrencyCode: snapshot.toCurrencyCode,
            rate: snapshot.rate
          }
        };
      } catch {
        return {
          tool: "getExchangeRate",
          args,
          text: await getExchangeRate(fromCurrencyCode, toCurrencyCode)
        };
      }
    }
    default: {
      const input = args.input?.trim() || userInput;
      return {
        tool: "generalChat",
        args: { input },
        text: await generalChat(history, input)
      };
    }
  }
}

function deriveDeterministicHint(userInput: string, results: ToolExecutionResult[]): string {
  const lower = userInput.toLowerCase();

  if (lower.includes("100") && (lower.includes("dollar") || lower.includes("דולר"))) {
    const rate = results.find((r) => r.tool === "getExchangeRate")?.numericValue;
    if (typeof rate === "number") {
      return `חישוב עזר: 100 * ${rate} = ${100 * rate}`;
    }
  }

  if (userInput.includes("פי כמה")) {
    const temperatures = results
      .filter((r) => r.tool === "getWeather")
      .map((r) => r.data?.temperatureC)
      .filter((v): v is number => typeof v === "number");
    if (temperatures.length >= 2 && temperatures[1] !== 0) {
      const ratio = temperatures[0] / temperatures[1];
      return `חישוב עזר: ${temperatures[0]} / ${temperatures[1]} = ${ratio.toFixed(2)}`;
    }
  }

  return "";
}

async function summarizeToolResults(
  userInput: string,
  history: Message[],
  results: ToolExecutionResult[]
): Promise<string> {
  if (!process.env.OPENAI_API_KEY) {
    return results[results.length - 1]?.text ?? "לא התקבלה תשובה.";
  }

  const hints = deriveDeterministicHint(userInput, results);
  const toolOutput = results
    .map((result, index) => `${index + 1}. ${result.tool}: ${result.text}`)
    .join("\n");

  const response = await plannerClient.responses.create({
    model: "gpt-4.1-mini",
    input: [
      {
        role: "system",
        content:
          "אתה מסכם תוצאות כלים. ענה בעברית בקצרה ובדיוק, ורק לפי התוצאות שסופקו."
      },
      ...history.map((m) => ({ role: m.role, content: m.content })),
      {
        role: "user",
        content:
          `שאלת המשתמש: ${userInput}\n\n` +
          `תוצאות כלים:\n${toolOutput}\n\n` +
          (hints ? `${hints}\n\n` : "") +
          "נסח תשובה סופית קצרה למשתמש."
      }
    ]
  });

  return response.output_text?.trim() ?? results[results.length - 1]?.text ?? "לא התקבלה תשובה.";
}

export async function routeRequest(
  userInput: string,
  history: Message[]
): Promise<{ answer: string; decision: RouteDecision }> {
  const plan = await buildPlan(userInput, history);
  const results: ToolExecutionResult[] = [];

  for (const step of plan.steps) {
    const result = await executeToolCall(step, results, userInput, history);
    results.push(result);
    if (step.tool === "generalChat") {
      break;
    }
  }

  const isSingle = results.length <= 1;
  const answer = isSingle && results[0]?.tool !== "generalChat"
    ? results[0].text
    : await summarizeToolResults(userInput, history, results);

  const decision: RouteDecision = {
    strategy: isSingle ? "single" : "multi",
    steps: plan.steps,
    results,
    primaryTool: results[0]?.tool ?? "generalChat"
  };

  return { answer, decision };
}
