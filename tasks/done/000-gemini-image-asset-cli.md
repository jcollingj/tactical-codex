# Gemini Image Asset CLI

## Objective
Create a Bun CLI command that generates image files for game assets using AI SDK with Google Gemini image generation.

## Plan
- Add a testable CLI module that parses args, validates inputs, and calls AI SDK `generateImage()`.
- Use `@ai-sdk/google` with a sensible default model and optional overrides for model/aspect ratio/output path.
- Expose a package script for the command and document usage in `README.md`.
- Cover success/error cases with unit tests before implementation changes.

## Acceptance Criteria
- [x] CLI generates an image file from a prompt using Google provider credentials.
- [x] CLI supports configurable output path and optional model/aspect-ratio arguments.
- [x] CLI returns clear validation errors for missing prompt or missing API key.
- [x] Automated tests cover parsing and image-generation execution paths.

## Execution Notes
- Added `src/lib/image-cli.ts` with:
  - Argument parsing for `--prompt`, `--out`, `--model`, `--aspect-ratio`, and `--help`
  - Validation for required prompt and allowed aspect ratios
  - Runtime API key guard for `GOOGLE_GENERATIVE_AI_API_KEY`
  - Image generation via AI SDK `generateImage()` + Google provider
  - Output file writing to configurable path (relative paths resolved against cwd)
- Added CLI entrypoint `src/cli/generate-image.ts`.
- Added package script `image:generate` in `package.json`.
- Added docs to `README.md` for setup and usage.
- Added `src/lib/image-cli.test.ts` and used TDD:
  - Red: test file failed with missing module
  - Green: implemented minimal CLI to satisfy tests
  - Refactor: added edge-case tests for unsupported aspect ratio and `--help`
- Added dependencies `ai` and `@ai-sdk/google`.

## Completion Notes
Completed and validated with `bun run check`.
Remaining work:
- Integrate generated asset metadata into any in-game content pipeline if needed in a future task (this CLI currently focuses on image file generation only).
