# Smart Agent Router

CLI project built with Bun + TypeScript that includes:
- Planner-based Router (tool orchestration)
- 4 capabilities: `getWeather`, `calculateMath`, `getExchangeRate`, `generalChat`
- Full persistence via `history.json` with `load/save/reset`
- Multi-step execution for complex requests (multiple tool calls)

## System Requirements
- pnpm (latest stable version)
- Bun (latest stable version)
- OpenAI API key in `OPENAI_API_KEY`

## Quick Start
1. Install dependencies:
   - `pnpm install`
2. Create a `.env` file from `.env.example` and add your key:
   - `OPENAI_API_KEY=...`
3. Run:
   - `pnpm dev`

## CLI Commands
- `/reset` - clears chat memory and deletes `history.json`
- `/exit` - saves history and exits

## Persistence
- `history.json` is stored at the project root.
- Each interaction stores a pair: `user` + `assistant`.
- History is injected into all LLM calls (planner and chat fallback).

## Technical Notes
- `getWeather` uses Open-Meteo (geocoding + weather).
- `calculateMath` uses `mathjs` deterministically.
- `getExchangeRate` uses Frankfurter (external live exchange rates).
- Router plan format supports one or more tool calls in order.

## Required Assignment Scenarios
Use these prompts to validate the submission:
- Single tool calls:
  - `כמה חם בתל אביב?`
  - `כמה זה דולר בשקלים?`
  - `כמה זה 150 ועוד 20?`
- Multi-tool calls:
  - `כמה Euro אפשר לקנות ב-100 דולר?`
  - `פי כמה מזג האוויר חם בדובאי מאשר בשטוקהולם?`
- General chat fallback:
  - `תן לי רעיון לפרויקט קטן לסופ"ש`
- Persistence checks:
  - restart app and verify `ברוך שובך`
  - run `/reset`, restart, verify fresh session
