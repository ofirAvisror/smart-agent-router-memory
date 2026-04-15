import OpenAI from "openai";
import type { Message } from "../types";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

export async function generalChat(history: Message[], userInput: string): Promise<string> {
  if (!process.env.OPENAI_API_KEY) {
    return "OPENAI_API_KEY is not configured. Update your .env file and try again.";
  }

  const response = await client.responses.create({
    model: "gpt-4.1-mini",
    input: [
      {
        role: "system",
        content:
          "You are a context-aware assistant. Respond briefly in English and use full chat history to maintain continuity."
      },
      ...history.map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: userInput }
    ]
  });

  return response.output_text?.trim() || "No response returned by the model.";
}
