#!/usr/bin/env bun
import path from "node:path";
import { runImageCli } from "../lib/image-cli";
import { getTileImageGenerationPlan, isSupportedTileArtStyle, type TileArtStyle } from "../lib/tile-image-prompts";

const parseStyle = (args: string[]): TileArtStyle => {
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (!arg) {
      continue;
    }

    if (arg === "--style") {
      const next = args[index + 1];
      if (!next || !isSupportedTileArtStyle(next)) {
        throw new Error("--style must be one of: pixel, painted");
      }

      return next;
    }

    if (arg.startsWith("--style=")) {
      const value = arg.slice("--style=".length);
      if (!isSupportedTileArtStyle(value)) {
        throw new Error("--style must be one of: pixel, painted");
      }

      return value;
    }
  }

  return "pixel";
};

const parseOutputDir = (args: string[], style: TileArtStyle): string => {
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (!arg) {
      continue;
    }

    if (arg === "--out-dir") {
      const next = args[index + 1]?.trim();
      if (!next) {
        throw new Error("Missing --out-dir value");
      }

      return next;
    }

    if (arg.startsWith("--out-dir=")) {
      const value = arg.slice("--out-dir=".length).trim();
      if (!value) {
        throw new Error("Missing --out-dir value");
      }

      return value;
    }
  }

  return path.join("data", "tile-textures", style);
};

const args = process.argv.slice(2);
if (args.includes("--help") || args.includes("-h")) {
  console.log(`Usage: bun run image:generate-tiles [--style pixel|painted] [--out-dir data/tile-textures/pixel]\n`);
  process.exit(0);
}

let style: TileArtStyle;
let outputDir: string;

try {
  style = parseStyle(args);
  outputDir = parseOutputDir(args, style);
} catch (error) {
  const message = error instanceof Error ? error.message : "Invalid arguments";
  console.error(message);
  process.exit(1);
}

const plan = getTileImageGenerationPlan(style);

for (const step of plan) {
  const outPath = path.join(outputDir, `${step.tileType}.png`);
  console.log(`Generating ${step.tileType} tile (${style})...`);

  const code = await runImageCli({
    argv: ["--prompt", step.prompt, "--out", outPath, "--aspect-ratio", "1:1"],
    env: process.env,
    cwd: process.cwd(),
  });

  if (code !== 0) {
    process.exit(code);
  }
}

console.log(`Tile set complete at ${path.resolve(outputDir)}`);
