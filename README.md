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
  - `How warm is it in Tel Aviv?`
  - `How much is one dollar in ILS?`
  - `What is 150 plus 20?`
- Multi-tool calls:
  - `How many euros can I buy with 100 dollars?`
  - `How many times is Dubai warmer than Stockholm?`
- General chat fallback:
  - `Give me an idea for a small weekend project`
- Persistence checks:
  - restart app and verify `Welcome back`
  - run `/reset`, restart, verify fresh session
