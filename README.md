# Smart Agent Router

CLI project built with Bun + TypeScript that includes:
- Intent Classification + Router
- 4 capabilities: `getWeather`, `calculateMath`, `getExchangeRate`, `generalChat`
- Full persistence via `history.json` with `load/save/reset`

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

## Technical Notes
- `getWeather` uses Open-Meteo (geocoding + weather).
- `calculateMath` uses `mathjs` deterministically.
- `getExchangeRate` uses a static mapping.
