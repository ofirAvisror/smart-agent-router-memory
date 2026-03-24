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

export function calculateMath(expression: string): string {
  if (!expression?.trim()) {
    return "לא התקבל ביטוי מתמטי לחישוב.";
  }

  const normalized = normalizeExpression(expression);
  if (!isSafeExpression(normalized)) {
    return "הביטוי מכיל תווים לא תקינים. ניתן להשתמש במספרים ובפעולות חשבון בלבד.";
  }

  try {
    const result = evaluate(normalized);
    return `תוצאת החישוב היא: ${result}`;
  } catch {
    return "לא הצלחתי לחשב את הביטוי. בדוק את תקינות הביטוי המתמטי.";
  }
}
