# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

vread.me — converts documents (URLs, PDFs, Google Docs) into spoken Spanish audio using multi-voice narration. Users paste a link or upload a PDF, the server extracts text, Claude annotates it with voice roles, ElevenLabs generates speech per role, and audio streams back via SSE.

**Live:** [vread.me](https://vread.me). Deployed on **Vercel** (moved from Railway, which cost too much for an always-on container). A Vercel function stops at 300 s (`maxDuration`), so a conversion reads at most `MAX_CHARS` characters (20,000 by default) and tells the listener.

## Commands

```bash
npm run dev      # Start dev server (localhost:3000)
npm run build    # Production build (also validates TypeScript)
npm run start    # Start production server
```

`npm test` checks the model, effort and length settings of the conversion route and that the docs match the Vercel deploy (no network, no API keys). No configured linter (Next.js 15.5 deprecated built-in lint).

## Environment Variables

```
ANTHROPIC_API_KEY=         # Required
ELEVENLABS_API_KEY=        # Required
ACCESS_KEYS=               # Required: one key per person, "name:key,name:key" (16+ chars); none = nobody gets in
ELEVENLABS_VOICE_ID=       # Optional (defaults to x5IDPSl4ZUbhosMmVFTk)
ELEVENLABS_ALT_VOICE_ID=   # Optional (used for "quote" voice role, defaults to main voice)
CLAUDE_MODEL=              # Optional (defaults to claude-sonnet-5-5; any current Claude model)
CLAUDE_EFFORT=             # Optional (low by default; low, medium, high, xhigh or max)
MAX_CHARS=                 # Optional (20000 by default: what fits in Vercel's 300 s)
```

The request to Claude sends no thinking setting and no temperature: both are
model-specific and current models reject the wrong ones with a 400. It sends
`output_config.effort`, which every current model accepts. The old hard-coded
`claude-sonnet-4-20250514` was retired on 2026-06-15 and broke every conversion.

## Architecture

Single Next.js 15 (App Router) app. No database, no accounts, no microservices. `/api/convert` and `/api/balance` require a personal access key in the `x-access-key` header (`lib/access.ts`, keys from `ACCESS_KEYS`); people ask alfredo@pixan.ai for one. Zero AI SDKs — all external API calls use native `fetch`.

### Pipeline (`app/api/convert/route.ts`)

```
Input → extract text → split into ~2000-char chunks → Claude Sonnet (streaming) rewrites with voice role annotations → parse [narrator]/[quote]/[data] segments → ElevenLabs TTS per segment with role-specific voice config → concatenate audio → SSE stream to client
```

Key design decisions:
- **Claude streaming API** (`stream: true`) with SSE response parsing for faster processing and AbortSignal support
- **Multi-voice**: Claude annotates output with `[narrator]`, `[quote]`, `[data]` tags. Each role maps to different ElevenLabs voice settings via `lib/voices.ts`
- **Concurrency control**: Global semaphores (`lib/queue.ts`) limit Claude (3) and ElevenLabs (2) concurrent calls across all requests
- **AbortSignal propagation**: Client disconnect aborts the full pipeline (Claude + ElevenLabs calls)
- **Structured logging**: JSON logs with trace IDs and timing via `lib/logger.ts`
- Chunks process in batches of 3 in parallel, emitted in order

### Key modules

- `lib/access.ts` — `whoseKey()`: which person's key was given, compared timing-safe against every `ACCESS_KEYS` entry
- `lib/extract.ts` — Text extraction: PDF (pdf-parse), Google Docs (export as txt), web pages (Readability + jsdom). Contains `splitIntoChunks`.
- `lib/logger.ts` — Structured JSON logger with trace IDs and `measure()` for timing operations
- `lib/queue.ts` — `Semaphore` class for API concurrency control. Global instances: `claudeLimit`, `elevenlabsLimit`
- `lib/voices.ts` — Voice configuration per role (narrator/quote/data). Different stability, style, similarity settings per role
- `app/api/convert/route.ts` — Full pipeline: extraction → Claude streaming → role parsing → multi-voice TTS → SSE
- `app/api/balance/route.ts` — Returns ElevenLabs character usage and Anthropic key status
- `app/read/page.tsx` — Conversion UI + Web Audio API player (AudioContext + AudioBufferSourceNode for gapless playback)
- `app/page.tsx` — Landing page with canvas particle animation (text → waveform morph loop)

### SSE Protocol

The `/api/convert` endpoint streams newline-delimited JSON events: `status`, `audio_chunk` (base64 MP3), `cost`, `complete`, `error`. Response includes `X-Trace-Id` header.

### Audio Player (Web Audio API)

The `AudioEngine` class in `app/read/page.tsx` uses `AudioContext` and `AudioBufferSourceNode` for gapless playback. Each chunk is decoded via `decodeAudioData` and played sequentially. Supports play/pause, seek across chunks, playback rate changes, and MP3 download.

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| Font | Inter (via next/font/google) |
| Text processing | Claude (`CLAUDE_MODEL`, Sonnet 5.5 by default; streaming, via fetch) |
| Speech synthesis | ElevenLabs Turbo v2.5 (multi-voice, via fetch) |
| PDF extraction | pdf-parse |
| Web extraction | @mozilla/readability + jsdom |
| Streaming | Server-Sent Events (SSE) |
| Deploy | Vercel |

## Design

Monochrome black & white. Inter font. Mobile-first with 44px touch targets. iOS Safari safe area support on sticky player. SVG favicon (audio waveform).

## Language

UI and error messages are in English. Claude's narration system prompt outputs Spanish audio content with role annotations.
