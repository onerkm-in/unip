# Unip

Unip is a lightweight desktop workspace for routing one prompt across many LLMs from one place.

The long-term direction is:

- keep the app lightweight and private-session friendly
- let one interface work with ChatGPT, Claude, Gemini, Perplexity, DeepSeek, and more
- add a supervisor that picks the best provider for the prompt
- support provider sign-in flows as the adapters mature
- keep the experience easy to copy, refine, and extend
- ship as a single desktop executable with one sibling support folder

## Current prototype

The current app is a local-first scaffold built with React, Vite, and Tauri.

It already includes:

- a unified prompt workspace
- auto and manual provider routing
- a supervisor panel with routing rationale
- copy-ready handoff generation for the chosen provider
- a private session toggle for local, lightweight use
- a native local workspace that creates `unip-support` next to the executable
- session persistence in `unip-support/memory/session.json`
- reserved `cache` and `chunks` directories for future local acceleration

This is still a product foundation, not a finished multi-provider client. The current routing is heuristic and local. Provider adapters, OAuth, and secure account storage are still ahead.

## Development

Install dependencies:

```bash
npm install
```

Run the web workspace:

```bash
npm run dev
```

Run checks:

```bash
npm run check
npm run typecheck
npm run build
```

Run the Tauri app:

```bash
npm run desktop:dev
```

Build the portable desktop executable without an installer:

```bash
npm run desktop:build
```

The resulting release executable is the right fit for the current product model: one `.exe` that sits in a folder you control, plus a sibling `unip-support` folder created on first launch.

## Project notes

- The main product scaffold lives in `src/features/chat`.
- Routing logic currently lives in `src/features/chat/supervisor.ts`.
- Provider metadata currently lives in `src/features/chat/provider-directory.ts`.
- The local workspace is created beside the executable, not in roaming app data.
- If the executable is moved without `unip-support`, the app starts fresh.
- If `unip-support` stays with the executable, the local context comes with it.
- The project now uses npm-based scripts instead of Bun-based scripts.

## Next steps

1. Add provider adapters for each LLM service.
2. Add secure sign-in and token storage.
3. Add a real supervisor workflow that can delegate to connected providers.
4. Add chunking, retrieval, and local memory ranking inside `unip-support`.
5. Add desktop packaging polish and release automation.
