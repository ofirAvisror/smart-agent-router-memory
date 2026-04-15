import "dotenv/config";
import { routeRequest } from "./router";
import { loadHistory, resetHistory, saveHistory } from "./storage/history";
import type { Message } from "./types";

const helpText = `
Commands:
- /reset  : reset memory and delete history.json
- /exit   : save and exit
`.trim();

const { history: loadedHistory, welcomeBack } = await loadHistory();
const history: Message[] = [...loadedHistory];

if (welcomeBack && history.length > 0) {
  console.log("Welcome back! Loaded your previous chat history.");
} else {
  console.log("Welcome! Starting a new chat session.");
}

console.log(helpText);

while (true) {
  const userInput = prompt("\nYou: ");
  if (!userInput) {
    continue;
  }

  const trimmed = userInput
    .trim()
    .replace(/^(you)\s*:\s*/iu, "");

  if (trimmed === "/exit") {
    await saveHistory(history);
    console.log("Goodbye! History was saved.");
    break;
  }

  if (trimmed === "/reset") {
    await resetHistory();
    history.length = 0;
    console.log("Memory reset. Started a clean chat.");
    continue;
  }

  const { answer, decision } = await routeRequest(trimmed, history);
  console.log(`Bot (${decision.primaryTool}/${decision.strategy}): ${answer}`);

  history.push({ role: "user", content: trimmed });
  history.push({ role: "assistant", content: answer });
  await saveHistory(history);
}
