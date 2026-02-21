import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateImage } from "ai";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";

const DEFAULT_MODEL = "gemini-3-pro-image-preview";
const DEFAULT_OUTPUT_DIR = "data/generated-images";
const SUPPORTED_ASPECT_RATIOS = [
  "1:1",
  "2:3",
  "3:2",
  "3:4",
  "4:3",
  "4:5",
  "5:4",
  "9:16",
  "16:9",
  "21:9",
] as const;
const SUPPORTED_ASPECT_RATIO_SET = new Set<string>(SUPPORTED_ASPECT_RATIOS);
type AspectRatioValue = (typeof SUPPORTED_ASPECT_RATIOS)[number];

const USAGE_TEXT = `Usage: bun run image:generate --prompt "top-down castle courtyard" [options]

Options:
  --prompt <text>         Required image prompt
  --out <path>            Output file path (default: data/generated-images/<prompt>-<timestamp>.png)
  --model <id>            Model id (default: gemini-3-pro-image-preview)
  --aspect-ratio <value>  One of: 1:1, 2:3, 3:2, 3:4, 4:3, 4:5, 5:4, 9:16, 16:9, 21:9
  --help                  Show help
`;

interface ParsedImageCliArgs {
  prompt: string;
  out: string;
  model: string;
  aspectRatio?: AspectRatioValue;
}

interface InternalParsedArgs extends ParsedImageCliArgs {
  help: boolean;
}

export interface GenerateImageInput {
  apiKey: string;
  prompt: string;
  model: string;
  aspectRatio?: AspectRatioValue;
}

interface GenerateImageOutput {
  bytes: Uint8Array;
}

type GenerateImageFn = (input: GenerateImageInput) => Promise<GenerateImageOutput>;
type MkdirFn = (path: string, options: { recursive: boolean }) => Promise<void>;
type WriteFileFn = (path: string, data: Uint8Array) => Promise<void>;

interface RunImageCliOptions {
  argv: string[];
  env: Record<string, string | undefined>;
  cwd?: string;
  now?: () => Date;
  log?: (message: string) => void;
  error?: (message: string) => void;
  generateImage?: GenerateImageFn;
  mkdir?: MkdirFn;
  writeFile?: WriteFileFn;
}

const readFlagValue = (rawArg: string, args: string[], index: number, flag: string): string => {
  const prefix = `${flag}=`;
  if (rawArg.startsWith(prefix)) {
    const value = rawArg.slice(prefix.length).trim();
    if (value.length === 0) {
      throw new Error(`Missing value for ${flag}`);
    }

    return value;
  }

  const next = args[index + 1]?.trim();
  if (!next || next.startsWith("--")) {
    throw new Error(`Missing value for ${flag}`);
  }

  return next;
};

const slugifyPrompt = (value: string): string => {
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return slug.length > 0 ? slug : "image";
};

const formatDateStamp = (date: Date): string => {
  const year = `${date.getFullYear()}`;
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  const hours = `${date.getHours()}`.padStart(2, "0");
  const minutes = `${date.getMinutes()}`.padStart(2, "0");
  const seconds = `${date.getSeconds()}`.padStart(2, "0");
  return `${year}${month}${day}-${hours}${minutes}${seconds}`;
};

const normalizeArgs = (args: string[], now: () => Date): InternalParsedArgs => {
  let prompt: string | undefined;
  let out: string | undefined;
  let model = DEFAULT_MODEL;
  let aspectRatio: string | undefined;
  let help = false;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg) {
      continue;
    }

    if (arg === "--help" || arg === "-h") {
      help = true;
      continue;
    }

    if (arg === "--prompt" || arg.startsWith("--prompt=")) {
      prompt = readFlagValue(arg, args, i, "--prompt");
      if (arg === "--prompt") {
        i += 1;
      }
      continue;
    }

    if (arg === "--out" || arg.startsWith("--out=")) {
      out = readFlagValue(arg, args, i, "--out");
      if (arg === "--out") {
        i += 1;
      }
      continue;
    }

    if (arg === "--model" || arg.startsWith("--model=")) {
      model = readFlagValue(arg, args, i, "--model");
      if (arg === "--model") {
        i += 1;
      }
      continue;
    }

    if (arg === "--aspect-ratio" || arg.startsWith("--aspect-ratio=")) {
      aspectRatio = readFlagValue(arg, args, i, "--aspect-ratio");
      if (arg === "--aspect-ratio") {
        i += 1;
      }
      continue;
    }

    throw new Error(`Unknown argument: ${arg}`);
  }

  if (help) {
    return {
      help: true,
      prompt: prompt ?? "",
      out: out ?? "",
      model,
      aspectRatio: aspectRatio as AspectRatioValue | undefined,
    };
  }

  if (!prompt || prompt.trim().length === 0) {
    throw new Error("Missing required --prompt value");
  }

  if (aspectRatio && !SUPPORTED_ASPECT_RATIO_SET.has(aspectRatio)) {
    throw new Error(`Unsupported --aspect-ratio "${aspectRatio}"`);
  }

  const resolvedOut =
    out && out.trim().length > 0
      ? out
      : path.join(DEFAULT_OUTPUT_DIR, `${slugifyPrompt(prompt)}-${formatDateStamp(now())}.png`);

  return {
    help: false,
    prompt,
    out: resolvedOut,
    model,
    aspectRatio: aspectRatio as AspectRatioValue | undefined,
  };
};

export const parseImageCliArgs = (argv: string[]): ParsedImageCliArgs => {
  const parsed = normalizeArgs(argv, () => new Date());
  if (parsed.help) {
    throw new Error("Help requested");
  }

  return {
    prompt: parsed.prompt,
    out: parsed.out,
    model: parsed.model,
    aspectRatio: parsed.aspectRatio,
  };
};

const resolveOutputPath = (cwd: string, out: string): string => {
  return path.isAbsolute(out) ? out : path.join(cwd, out);
};

const extractImageBytes = (result: unknown): Uint8Array => {
  const withImage = result as { image?: unknown; images?: unknown[] };
  const image = withImage.image ?? (Array.isArray(withImage.images) ? withImage.images[0] : undefined);

  if (image && typeof image === "object") {
    const typed = image as { uint8Array?: unknown; base64?: unknown };
    if (typed.uint8Array instanceof Uint8Array) {
      return typed.uint8Array;
    }

    if (typeof typed.base64 === "string") {
      return Uint8Array.from(Buffer.from(typed.base64, "base64"));
    }
  }

  throw new Error("AI SDK did not return an image payload.");
};

const generateWithGoogle: GenerateImageFn = async input => {
  const google = createGoogleGenerativeAI({ apiKey: input.apiKey });
  const result = await generateImage({
    model: google.image(input.model),
    prompt: input.prompt,
    ...(input.aspectRatio ? { aspectRatio: input.aspectRatio } : {}),
  });

  return {
    bytes: extractImageBytes(result),
  };
};

export const runImageCli = async (options: RunImageCliOptions): Promise<number> => {
  const cwd = options.cwd ?? process.cwd();
  const now = options.now ?? (() => new Date());
  const log = options.log ?? console.log;
  const error = options.error ?? console.error;
  const mkdirFn = options.mkdir ?? mkdir;
  const writeFileFn = options.writeFile ?? writeFile;
  const generateImageFn = options.generateImage ?? generateWithGoogle;

  let parsed: InternalParsedArgs;
  try {
    parsed = normalizeArgs(options.argv, now);
  } catch (parseError) {
    const message = parseError instanceof Error ? parseError.message : "Invalid CLI arguments";
    error(message);
    log(USAGE_TEXT);
    return 1;
  }

  if (parsed.help) {
    log(USAGE_TEXT);
    return 0;
  }

  const apiKey = options.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
  if (!apiKey) {
    error("Missing GOOGLE_GENERATIVE_AI_API_KEY environment variable.");
    return 1;
  }

  const outputPath = resolveOutputPath(cwd, parsed.out);
  try {
    const generated = await generateImageFn({
      apiKey,
      prompt: parsed.prompt,
      model: parsed.model,
      aspectRatio: parsed.aspectRatio,
    });

    await mkdirFn(path.dirname(outputPath), { recursive: true });
    await writeFileFn(outputPath, generated.bytes);
    log(`Generated image saved to ${outputPath}`);
    return 0;
  } catch (generationError) {
    const message = generationError instanceof Error ? generationError.message : "Failed to generate image.";
    error(`Image generation failed: ${message}`);
    return 1;
  }
};
