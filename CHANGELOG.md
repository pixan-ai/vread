# Changelog

All notable changes to vread are documented here.

## 2026-12-02

### Changed

- vread moved from Railway to Vercel ([#2](https://github.com/pixan-ai/vread/pull/2)). Railway cost too
  much for an always-on container. Vercel functions stop at 300 s, so a conversion now reads at most
  `MAX_CHARS` characters (20,000 by default), cut at a sentence end, and tells the listener.
- The model comes from `CLAUDE_MODEL` (default `claude-sonnet-5-5`) and the effort from
  `CLAUDE_EFFORT` (default `low`) ([#2](https://github.com/pixan-ai/vread/pull/2)). The hard-coded
  `claude-sonnet-4-20250514` had been retired on 2026-06-15, so every conversion failed. The request
  sends no model-specific thinking setting.
- `public/llm.txt` and the README describe the Vercel deploy, the current model and the Web Audio API
  player. They still said Railway, Claude Sonnet 4, and a player built on HTML5 `<audio>` elements.

### Added

- MIT license ([#1](https://github.com/pixan-ai/vread/pull/1)). The repository was public with no
  license, so nobody had permission to use, change or share the code.
- `npm test`: acceptance checks for the model, effort and length settings and for the docs. They run
  without a network or API keys.
