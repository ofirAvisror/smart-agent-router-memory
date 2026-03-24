const exchangeRatesILS: Record<string, number> = {
  USD: 3.75,
  EUR: 4.08,
  GBP: 4.76
};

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

function normalizeCurrency(value?: string): string {
  const normalized = value?.trim().toUpperCase();
  if (!normalized) return "";
  if (exchangeRatesILS[normalized] || normalized === "ILS") return normalized;
  return currencyNamesHeToCode[value?.trim() ?? ""] ?? normalized;
}

function formatRate(rate: number): string {
  return rate.toFixed(4).replace(/\.?0+$/, "");
}

export function getExchangeRate(fromCurrencyCode: string, toCurrencyCode?: string): string {
  const from = normalizeCurrency(fromCurrencyCode);
  const to = normalizeCurrency(toCurrencyCode) || "ILS";

  if (!from) {
    return "לא התקבל קוד מטבע תקין.";
  }

  if (from === to) {
    return `שער ההמרה מ-${from} ל-${to} הוא 1.`;
  }

  const fromToIls = from === "ILS" ? 1 : exchangeRatesILS[from];
  const toToIls = to === "ILS" ? 1 : exchangeRatesILS[to];

  if (!fromToIls) {
    return `אין לי שער זמין עבור המטבע ${from}.`;
  }
  if (!toToIls) {
    return `אין לי שער זמין עבור המטבע ${to}.`;
  }

  const rate = fromToIls / toToIls;
  return `שער ההמרה מ-${from} ל-${to} הוא ${formatRate(rate)}.`;
}
