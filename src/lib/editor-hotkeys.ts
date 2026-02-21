import { TILE_TYPES, type TileType } from "../shared/game-types";

export interface CursorPosition {
  x: number;
  y: number;
}

type ShiftArrowAction = "elevation-up" | "elevation-down" | "tile-prev" | "tile-next";
type SetPiecePaintHotkeyAction = "clear-selection" | "select-or-place";

const TILE_HOTKEYS: Record<string, TileType> = {
  "1": "grass",
  "2": "forest",
  "3": "water",
  "4": "mountain",
  "5": "road",
  g: "grass",
  f: "forest",
  w: "water",
  r: "road",
};

export const moveCursorByKey = (
  cursor: CursorPosition,
  mapWidth: number,
  mapHeight: number,
  key: string
): CursorPosition | null => {
  let nextX = cursor.x;
  let nextY = cursor.y;

  switch (key) {
    case "ArrowUp":
      nextY -= 1;
      break;
    case "ArrowDown":
      nextY += 1;
      break;
    case "ArrowLeft":
      nextX -= 1;
      break;
    case "ArrowRight":
      nextX += 1;
      break;
    default:
      return null;
  }

  return {
    x: Math.max(0, Math.min(mapWidth - 1, nextX)),
    y: Math.max(0, Math.min(mapHeight - 1, nextY)),
  };
};

export const hotkeyToTileType = (key: string): TileType | null => {
  const mapped = TILE_HOTKEYS[key.toLowerCase()];
  return mapped ?? null;
};

export const hotkeyToElevationDelta = (key: string): number => {
  if (key === "]" || key === "=" || key === "+") {
    return 1;
  }

  if (key === "[" || key === "-" || key === "_") {
    return -1;
  }

  return 0;
};

export const shiftArrowToAction = (key: string, shiftKey: boolean): ShiftArrowAction | null => {
  if (!shiftKey) {
    return null;
  }

  switch (key) {
    case "ArrowUp":
      return "elevation-up";
    case "ArrowDown":
      return "elevation-down";
    case "ArrowLeft":
      return "tile-prev";
    case "ArrowRight":
      return "tile-next";
    default:
      return null;
  }
};

export const cycleTileType = (current: TileType, direction: -1 | 1): TileType => {
  const index = TILE_TYPES.indexOf(current);
  const safeIndex = index >= 0 ? index : 0;
  const nextIndex = (safeIndex + direction + TILE_TYPES.length) % TILE_TYPES.length;
  return TILE_TYPES[nextIndex] as TileType;
};

export const isPaintHotkey = (key: string): boolean => {
  return key === " " || key === "Enter" || key.toLowerCase() === "p";
};

export const isSaveHotkey = (key: string): boolean => {
  return key.toLowerCase() === "s";
};

export const resolveSetPiecePaintHotkeyAction = (hasSelectedUnit: boolean): SetPiecePaintHotkeyAction => {
  return hasSelectedUnit ? "clear-selection" : "select-or-place";
};
