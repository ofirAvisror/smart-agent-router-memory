import OpenAI from "openai";
import type { Message } from "../types";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

export async function generalChat(history: Message[], userInput: string): Promise<string> {
  if (!process.env.OPENAI_API_KEY) {
    return "לא הוגדר OPENAI_API_KEY. עדכן קובץ .env ונסה שוב.";
  }

  const response = await client.responses.create({
    model: "gpt-4.1-mini",
    input: [
      {
        role: "system",
        content:
          "אתה עוזר חכם וצמוד הקשר. השב בקצרה ובעברית, והיעזר בכל ההיסטוריה כדי לשמור רצף שיחה."
      },
      ...history.map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: userInput }
    ]
  });

  return response.output_text?.trim() || "לא התקבלה תשובה מהמודל.";
}
