import { evaluate } from "mathjs";

function normalizeExpression(input: string): string {
  return input
    .replace(/,/g, "")
    .replace(/חלקי/g, "/")
    .replace(/כפול/g, "*")
    .replace(/פלוס/g, "+")
    .replace(/מינוס/g, "-")
    .replace(/ועוד/g, "+")
    .replace(/פחות/g, "-")
    .replace(/÷/g, "/")
    .replace(/×/g, "*")
    .trim();
}

function isSafeExpression(expression: string): boolean {
  return /^[0-9+\-*/().\s^%]+$/.test(expression);
}

export function calculateMathValue(expression: string): number {
  if (!expression?.trim()) {
    throw new Error("לא התקבל ביטוי מתמטי לחישוב.");
  }

  const normalized = normalizeExpression(expression);
  if (!isSafeExpression(normalized)) {
    throw new Error("הביטוי מכיל תווים לא תקינים. ניתן להשתמש במספרים ובפעולות חשבון בלבד.");
  }

  const result = evaluate(normalized);
  if (typeof result !== "number" || Number.isNaN(result)) {
    throw new Error("לא הצלחתי לחשב את הביטוי. בדוק את תקינות הביטוי המתמטי.");
  }
  return result;
}

export function calculateMath(expression: string): string {
  try {
    const result = calculateMathValue(expression);
    return `תוצאת החישוב היא: ${result}`;
  } catch (error) {
    if (error instanceof Error) {
      return error.message;
    }
    return "לא הצלחתי לחשב את הביטוי. בדוק את תקינות הביטוי המתמטי.";
  }
}
