import { describe, expect, test } from "bun:test";
import { getTileImageGenerationPlan, getTilePrompt, isSupportedTileArtStyle, TILE_ART_STYLES } from "./tile-image-prompts";

describe("tile image prompts", () => {
  test("supports known styles", () => {
    expect(TILE_ART_STYLES).toEqual(["pixel", "painted"]);
    expect(isSupportedTileArtStyle("pixel")).toBe(true);
    expect(isSupportedTileArtStyle("painted")).toBe(true);
    expect(isSupportedTileArtStyle("comic")).toBe(false);
  });

  test("builds terrain-specific prompts", () => {
    const prompt = getTilePrompt("forest", "pixel");
    expect(prompt).toContain("pixel art");
    expect(prompt).toContain("forest");
    expect(prompt).toContain("no characters");
  });

  test("builds full generation plan", () => {
    const plan = getTileImageGenerationPlan("pixel");
    expect(plan).toHaveLength(5);
    expect(plan.map(item => item.tileType).sort()).toEqual(["forest", "grass", "mountain", "road", "water"]);
  });
});
