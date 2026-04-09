const FRANKFURTER_LATEST_URL = "https://api.frankfurter.app/latest";

const currencyNamesHeToCode: Record<string, string> = {
  "דולר": "USD",
  "דולר אמריקאי": "USD",
  "יורו": "EUR",
  "אירו": "EUR",
  "פאונד": "GBP",
  "ליש\"ט": "GBP",
  "שקל": "ILS",
  "שח": "ILS",
  "ש\"ח": "ILS",
};

export interface ExchangeSnapshot {
  fromCurrencyCode: string;
  toCurrencyCode: string;
  rate: number;
}

function normalizeCurrency(value?: string): string {
  const normalized = value?.trim().toUpperCase();
  if (!normalized) return "";
  if (/^[A-Z]{3}$/.test(normalized)) return normalized;
  return currencyNamesHeToCode[value?.trim() ?? ""] ?? normalized;
}

function formatRate(rate: number): string {
  return rate.toFixed(4).replace(/\.?0+$/, "");
}

export async function getExchangeRateSnapshot(
  fromCurrencyCode: string,
  toCurrencyCode?: string
): Promise<ExchangeSnapshot> {
  const from = normalizeCurrency(fromCurrencyCode);
  const to = normalizeCurrency(toCurrencyCode) || "ILS";

  if (!from) {
    throw new Error("לא התקבל קוד מטבע תקין.");
  }

  if (from === to) {
    return {
      fromCurrencyCode: from,
      toCurrencyCode: to,
      rate: 1
    };
  }

  const url =
    `${FRANKFURTER_LATEST_URL}?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("נכשלתי בפנייה לשירות שערי חליפין חיצוני.");
  }

  const payload = (await response.json()) as {
    rates?: Record<string, number>;
    amount?: number;
    base?: string;
    date?: string;
  };

  const rate = payload.rates?.[to];
  if (typeof rate !== "number" || Number.isNaN(rate)) {
    throw new Error(`אין לי שער זמין עבור ${from} -> ${to}.`);
  }

  return {
    fromCurrencyCode: from,
    toCurrencyCode: to,
    rate
  };
}

export async function getExchangeRate(
  fromCurrencyCode: string,
  toCurrencyCode?: string
): Promise<string> {
  try {
    const snapshot = await getExchangeRateSnapshot(fromCurrencyCode, toCurrencyCode);
    return `שער ההמרה מ-${snapshot.fromCurrencyCode} ל-${snapshot.toCurrencyCode} הוא ${formatRate(snapshot.rate)}.`;
  } catch (error) {
    if (error instanceof Error) {
      return error.message;
    }
    return "אירעה שגיאה בלתי צפויה בשליפת שער חליפין.";
  }
}
