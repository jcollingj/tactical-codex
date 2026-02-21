import { describe, expect, mock, test } from "bun:test";
import { parseImageCliArgs, runImageCli, type GenerateImageInput } from "./image-cli";

describe("parseImageCliArgs", () => {
  test("parses required and optional flags", () => {
    const parsed = parseImageCliArgs([
      "--prompt",
      "isometric stone keep",
      "--out",
      "assets/keep.png",
      "--model",
      "gemini-3-pro-image-preview",
      "--aspect-ratio",
      "16:9",
    ]);

    expect(parsed.prompt).toBe("isometric stone keep");
    expect(parsed.out).toBe("assets/keep.png");
    expect(parsed.model).toBe("gemini-3-pro-image-preview");
    expect(parsed.aspectRatio).toBe("16:9");
  });

  test("throws when prompt is missing", () => {
    expect(() => parseImageCliArgs(["--out", "assets/keep.png"])).toThrow("Missing required --prompt value");
  });

  test("throws on unsupported aspect ratios", () => {
    expect(() => parseImageCliArgs(["--prompt", "castle", "--aspect-ratio", "10:10"])).toThrow(
      'Unsupported --aspect-ratio "10:10"'
    );
  });
});

describe("runImageCli", () => {
  test("returns error when GOOGLE_GENERATIVE_AI_API_KEY is missing", async () => {
    const errors: string[] = [];
    const code = await runImageCli({
      argv: ["--prompt", "forest battle map"],
      env: {},
      error: message => errors.push(message),
    });

    expect(code).toBe(1);
    expect(errors.some(message => message.includes("GOOGLE_GENERATIVE_AI_API_KEY"))).toBe(true);
  });

  test("generates and writes an image file", async () => {
    const outputLogs: string[] = [];
    const fakeBytes = new Uint8Array([1, 2, 3, 4]);
    const generateImage = mock(async (input: GenerateImageInput) => {
      void input;
      return { bytes: fakeBytes };
    });
    const mkdir = mock(async () => undefined);
    const writeFile = mock(async () => undefined);

    const code = await runImageCli({
      argv: [
        "--prompt",
        "top-down castle courtyard",
        "--out",
        "generated/courtyard.png",
        "--aspect-ratio",
        "1:1",
      ],
      env: { GOOGLE_GENERATIVE_AI_API_KEY: "test-key" },
      cwd: "/tmp/game",
      generateImage,
      mkdir,
      writeFile,
      log: message => outputLogs.push(message),
    });

    expect(code).toBe(0);
    expect(generateImage).toHaveBeenCalledTimes(1);
    const firstCall = generateImage.mock.calls[0] as [GenerateImageInput];
    expect(firstCall[0]).toEqual({
      apiKey: "test-key",
      prompt: "top-down castle courtyard",
      model: "gemini-3-pro-image-preview",
      aspectRatio: "1:1",
    });
    expect(mkdir).toHaveBeenCalledWith("/tmp/game/generated", { recursive: true });
    expect(writeFile).toHaveBeenCalledWith("/tmp/game/generated/courtyard.png", fakeBytes);
    expect(outputLogs.some(message => message.includes("/tmp/game/generated/courtyard.png"))).toBe(true);
  });

  test("prints usage and exits 0 for --help", async () => {
    const logs: string[] = [];
    const code = await runImageCli({
      argv: ["--help"],
      env: {},
      log: message => logs.push(message),
    });

    expect(code).toBe(0);
    expect(logs.some(line => line.includes("Usage: bun run image:generate"))).toBe(true);
  });
});
