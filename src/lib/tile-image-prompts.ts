import { TILE_TYPES, type TileType } from "../shared/game-types";

export const TILE_ART_STYLES = ["pixel", "painted"] as const;
export type TileArtStyle = (typeof TILE_ART_STYLES)[number];

const tileImagePromptByType: Record<TileType, string> = {
  grass: "lush grass terrain with subtle dirt texture",
  forest: "dense forest canopy terrain tile with deep green foliage",
  water: "shallow blue water terrain with small ripple details",
  mountain: "rocky mountain terrain with stone ridges",
  road: "packed dirt and cobblestone tactical road terrain",
};

const styleLeadByKey: Record<TileArtStyle, string> = {
  pixel:
    "Top-down tactical RPG pixel art terrain tile, 64x64 style, clean silhouette, crisp edges, no text, no characters, no border, no frame, no border line, no outer margin, seamless borderless tile, edges must align perfectly with neighboring tiles:",
  painted:
    "Top-down hand-painted tactical RPG terrain tile, clean game-ready texture, no text, no characters, no border, no frame, no border line, no outer margin, seamless borderless tile, edges must align perfectly with neighboring tiles:",
};

export const isSupportedTileArtStyle = (value: string): value is TileArtStyle => {
  return TILE_ART_STYLES.includes(value as TileArtStyle);
};

export const getTilePrompt = (tileType: TileType, style: TileArtStyle): string => {
  return `${styleLeadByKey[style]} ${tileImagePromptByType[tileType]}`;
};

export const getTileImageGenerationPlan = (style: TileArtStyle) => {
  return TILE_TYPES.map(tileType => ({
    tileType,
    prompt: getTilePrompt(tileType, style),
  }));
};
