interface GeoResult {
  latitude: number;
  longitude: number;
  name: string;
  country?: string;
}

export interface WeatherSnapshot {
  city: string;
  temperatureC: number;
  description: string;
}

function weatherCodeToText(code: number): string {
  const map: Record<number, string> = {
    0: "בהיר",
    1: "בהיר ברובו",
    2: "מעונן חלקית",
    3: "מעונן",
    45: "ערפל",
    48: "ערפל קפוא",
    51: "טפטוף קל",
    53: "טפטוף בינוני",
    55: "טפטוף כבד",
    56: "טפטוף קפוא קל",
    57: "טפטוף קפוא כבד",
    61: "גשם קל",
    63: "גשם בינוני",
    65: "גשם כבד",
    66: "גשם קפוא קל",
    67: "גשם קפוא כבד",
    71: "שלג קל",
    73: "שלג בינוני",
    75: "שלג כבד",
    77: "גרגרי שלג",
    80: "ממטרים קלים",
    81: "ממטרים בינוניים",
    82: "ממטרים כבדים",
    85: "ממטרי שלג קלים",
    86: "ממטרי שלג כבדים",
    95: "סופת רעמים",
    96: "סופת רעמים עם ברד קל",
    99: "סופת רעמים עם ברד כבד"
  };
  return map[code] ?? "מצב לא ידוע";
}

async function geocodeCity(city: string): Promise<GeoResult | null> {
  const url =
    "https://geocoding-api.open-meteo.com/v1/search?count=1&language=he&name=" +
    encodeURIComponent(city);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Weather geocoding request failed");
  }

  const json = (await response.json()) as {
    results?: Array<{
      latitude: number;
      longitude: number;
      name: string;
      country?: string;
    }>;
  };

  if (!json.results || json.results.length === 0) {
    return null;
  }
  return json.results[0];
}

export async function getWeatherSnapshot(city: string): Promise<WeatherSnapshot> {
  if (!city?.trim()) {
    throw new Error("לא התקבלה עיר תקינה לשאילתת מזג אוויר.");
  }

  const geo = await geocodeCity(city.trim());
  if (!geo) {
    throw new Error(`לא מצאתי את העיר "${city}".`);
  }

  const weatherUrl =
    "https://api.open-meteo.com/v1/forecast?current=temperature_2m,weather_code&timezone=auto&latitude=" +
    encodeURIComponent(String(geo.latitude)) +
    "&longitude=" +
    encodeURIComponent(String(geo.longitude));

  const weatherResponse = await fetch(weatherUrl);
  if (!weatherResponse.ok) {
    throw new Error("Weather forecast request failed");
  }

  const weatherJson = (await weatherResponse.json()) as {
    current?: {
      temperature_2m: number;
      weather_code: number;
    };
  };

  const current = weatherJson.current;
  if (!current) {
    throw new Error("לא הצלחתי למשוך נתוני מזג אוויר עדכניים כרגע.");
  }

  const description = weatherCodeToText(current.weather_code);
  return {
    city: geo.name,
    temperatureC: current.temperature_2m,
    description
  };
}

export async function getWeather(city: string): Promise<string> {
  try {
    const snapshot = await getWeatherSnapshot(city);
    return `${snapshot.city}: ${snapshot.temperatureC} מעלות, ${snapshot.description}.`;
  } catch (error) {
    if (error instanceof Error) {
      return error.message;
    }
    return "אירעה שגיאה בלתי צפויה בשליפת מזג האוויר.";
  }
}
