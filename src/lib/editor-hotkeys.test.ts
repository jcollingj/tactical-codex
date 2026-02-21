import { describe, expect, test } from "bun:test";
import {
  cycleTileType,
  hotkeyToElevationDelta,
  hotkeyToTileType,
  isPaintHotkey,
  isSaveHotkey,
  moveCursorByKey,
  resolveSetPiecePaintHotkeyAction,
  shiftArrowToAction,
  type CursorPosition,
} from "./editor-hotkeys";

describe("editor keyboard hotkeys", () => {
  test("moves cursor with arrow keys and clamps map bounds", () => {
    const start: CursorPosition = { x: 0, y: 0 };

    expect(moveCursorByKey(start, 6, 6, "ArrowUp")).toEqual({ x: 0, y: 0 });
    expect(moveCursorByKey(start, 6, 6, "ArrowLeft")).toEqual({ x: 0, y: 0 });
    expect(moveCursorByKey(start, 6, 6, "ArrowRight")).toEqual({ x: 1, y: 0 });
    expect(moveCursorByKey(start, 6, 6, "ArrowDown")).toEqual({ x: 0, y: 1 });
    expect(moveCursorByKey({ x: 5, y: 5 }, 6, 6, "ArrowRight")).toEqual({ x: 5, y: 5 });
    expect(moveCursorByKey({ x: 5, y: 5 }, 6, 6, "ArrowDown")).toEqual({ x: 5, y: 5 });
    expect(moveCursorByKey(start, 6, 6, "x")).toBeNull();
  });

  test("maps terrain hotkeys", () => {
    expect(hotkeyToTileType("1")).toBe("grass");
    expect(hotkeyToTileType("2")).toBe("forest");
    expect(hotkeyToTileType("3")).toBe("water");
    expect(hotkeyToTileType("4")).toBe("mountain");
    expect(hotkeyToTileType("5")).toBe("road");
    expect(hotkeyToTileType("G")).toBe("grass");
    expect(hotkeyToTileType("f")).toBe("forest");
    expect(hotkeyToTileType("W")).toBe("water");
    expect(hotkeyToTileType("m")).toBeNull();
    expect(hotkeyToTileType("R")).toBe("road");
    expect(hotkeyToTileType("0")).toBeNull();
  });

  test("maps elevation adjustment hotkeys", () => {
    expect(hotkeyToElevationDelta("]")).toBe(1);
    expect(hotkeyToElevationDelta("+")).toBe(1);
    expect(hotkeyToElevationDelta("=")).toBe(1);
    expect(hotkeyToElevationDelta("[")).toBe(-1);
    expect(hotkeyToElevationDelta("-")).toBe(-1);
    expect(hotkeyToElevationDelta("_")).toBe(-1);
    expect(hotkeyToElevationDelta("x")).toBe(0);
  });

  test("maps shift+arrow actions for selected tile editing", () => {
    expect(shiftArrowToAction("ArrowUp", true)).toBe("elevation-up");
    expect(shiftArrowToAction("ArrowDown", true)).toBe("elevation-down");
    expect(shiftArrowToAction("ArrowLeft", true)).toBe("tile-prev");
    expect(shiftArrowToAction("ArrowRight", true)).toBe("tile-next");
    expect(shiftArrowToAction("ArrowRight", false)).toBeNull();
    expect(shiftArrowToAction("x", true)).toBeNull();
  });

  test("cycles tile types for shift left/right", () => {
    expect(cycleTileType("grass", 1)).toBe("forest");
    expect(cycleTileType("road", 1)).toBe("grass");
    expect(cycleTileType("forest", -1)).toBe("grass");
    expect(cycleTileType("grass", -1)).toBe("road");
  });

  test("maps paint and save hotkeys", () => {
    expect(isPaintHotkey(" ")).toBe(true);
    expect(isPaintHotkey("Enter")).toBe(true);
    expect(isPaintHotkey("p")).toBe(true);
    expect(isPaintHotkey("P")).toBe(true);
    expect(isPaintHotkey("x")).toBe(false);

    expect(isSaveHotkey("s")).toBe(true);
    expect(isSaveHotkey("S")).toBe(true);
    expect(isSaveHotkey("x")).toBe(false);
  });

  test("space in set-piece mode clears selection when a unit is selected", () => {
    expect(resolveSetPiecePaintHotkeyAction(true)).toBe("clear-selection");
    expect(resolveSetPiecePaintHotkeyAction(false)).toBe("select-or-place");
  });
});
