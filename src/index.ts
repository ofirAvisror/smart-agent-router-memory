import "dotenv/config";
import { routeRequest } from "./router";
import { loadHistory, resetHistory, saveHistory } from "./storage/history";
import type { Message } from "./types";

const helpText = `
פקודות:
- /reset  : איפוס זיכרון ומחיקת history.json
- /exit   : יציאה מהתוכנית
`.trim();

const { history: loadedHistory, welcomeBack } = await loadHistory();
const history: Message[] = [...loadedHistory];

if (welcomeBack && history.length > 0) {
  console.log("ברוך שובך! טענתי את היסטוריית השיחה הקודמת.");
} else {
  console.log("ברוך הבא! נתחיל שיחה חדשה.");
}

console.log(helpText);

while (true) {
  const userInput = prompt("\nאתה: ");
  if (!userInput) {
    continue;
  }

  const trimmed = userInput
    .trim()
    .replace(/^(אתה|את|את\/ה)\s*:\s*/u, "");

  if (trimmed === "/exit") {
    await saveHistory(history);
    console.log("להתראות! ההיסטוריה נשמרה.");
    break;
  }

  if (trimmed === "/reset") {
    await resetHistory();
    history.length = 0;
    console.log("הזיכרון אופס. התחלנו שיחה חדשה.");
    continue;
  }

  const { answer, decision } = await routeRequest(trimmed, history);
  console.log(`בוט (${decision.primaryTool}/${decision.strategy}): ${answer}`);

  history.push({ role: "user", content: trimmed });
  history.push({ role: "assistant", content: answer });
  await saveHistory(history);
}
