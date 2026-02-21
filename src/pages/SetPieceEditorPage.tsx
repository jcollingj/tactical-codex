import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MapCanvas } from "@/components/game/MapCanvas";
import { battleApi, gameApi } from "@/lib/game-api";
import type { TileArtStyle } from "@/lib/tile-image-prompts";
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
} from "@/lib/editor-hotkeys";
import {
  type ClassDefinition,
  type MapSummary,
  type PlayerSide,
  type SetPieceUnitPlacement,
  type SetPieceSummary,
  type TacticalMap,
  TILE_TYPES,
  type TileType,
} from "@/shared/game-types";
import "../index.css";

const TILE_LABELS: Record<TileType, string> = {
  grass: "Grass",
  forest: "Forest",
  water: "Water",
  mountain: "Mountain",
  road: "Road",
};

const MIN_ELEVATION = 0;
const MAX_ELEVATION = 10;
type TileVisualStyle = "flat" | TileArtStyle;
type EditorMode = "terrain" | "set-piece-units";

const SIDE_LABELS: Record<PlayerSide, string> = {
  player1: "Player 1",
  player2: "Player 2",
};
const SIDE_SHORT_LABELS: Record<PlayerSide, string> = {
  player1: "P1",
  player2: "P2",
};
const SIDE_BADGE_STYLES: Record<PlayerSide, { active: string; base: string }> = {
  player1: {
    active: "text-cyan-200 border-cyan-300 bg-cyan-500/25",
    base: "text-cyan-200 border-cyan-500/40 bg-cyan-500/10",
  },
  player2: {
    active: "text-rose-200 border-rose-300 bg-rose-500/25",
    base: "text-rose-200 border-rose-500/40 bg-rose-500/10",
  },
};

const getSideButtonClass = (side: PlayerSide, isActive: boolean) =>
  `rounded-md border px-2 py-1 text-[11px] ${isActive ? SIDE_BADGE_STYLES[side].active : SIDE_BADGE_STYLES[side].base}`;

export function SetPieceEditorPage() {
  const [cursor, setCursor] = useState<CursorPosition>({ x: 0, y: 0 });
  const [maps, setMaps] = useState<MapSummary[]>([]);
  const [selectedMapId, setSelectedMapId] = useState<number | null>(null);
  const [currentMap, setCurrentMap] = useState<TacticalMap | null>(null);
  const [classes, setClasses] = useState<ClassDefinition[]>([]);
  const [setPieces, setSetPieces] = useState<SetPieceSummary[]>([]);

  const [paintTileType, setPaintTileType] = useState<TileType>("grass");
  const [paintElevation, setPaintElevation] = useState(0);
  const [tileVisualStyle, setTileVisualStyle] = useState<TileVisualStyle>("pixel");
  const [editorMode, setEditorMode] = useState<EditorMode>("terrain");

  const [mapName, setMapName] = useState("Frontline Arena");
  const [mapWidth, setMapWidth] = useState("12");
  const [mapHeight, setMapHeight] = useState("12");
  const [mapDefaultElevation, setMapDefaultElevation] = useState("0");
  const [setPieceName, setSetPieceName] = useState("Skirmish Set Piece");
  const [setPiecePlayerOne, setSetPiecePlayerOne] = useState("Player 1");
  const [setPiecePlayerTwo, setSetPiecePlayerTwo] = useState("Player 2");
  const [setPieceMapId, setSetPieceMapId] = useState("");
  const [setPieceUnits, setSetPieceUnits] = useState<SetPieceUnitPlacement[]>([]);
  const [selectedSetPieceUnit, setSelectedSetPieceUnit] = useState<{ x: number; y: number } | null>(null);
  const [selectedSetPieceUnitIndex, setSelectedSetPieceUnitIndex] = useState<number | null>(null);
  const [unitPlacementSide, setUnitPlacementSide] = useState<PlayerSide>("player1");
  const [unitPlacementClassId, setUnitPlacementClassId] = useState("knight");
  const [unitPlacementX, setUnitPlacementX] = useState(0);
  const [unitPlacementY, setUnitPlacementY] = useState(0);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isCreatingSetPiece, setIsCreatingSetPiece] = useState(false);
  const [isResumingSetPiece, setIsResumingSetPiece] = useState(false);
  const [launchingSetPieceId, setLaunchingSetPieceId] = useState<number | null>(null);
  const [hasUnsavedPaint, setHasUnsavedPaint] = useState(false);
  const cursorRef = useRef<CursorPosition>({ x: 0, y: 0 });
  const selectedSetPieceUnitRef = useRef<{ x: number; y: number } | null>(null);
  const selectedSetPieceUnitIndexRef = useRef<number | null>(null);
  const setPieceUnitsRef = useRef<SetPieceUnitPlacement[]>([]);
  const skipNextAutoSaveRef = useRef(true);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isSetPieceMode = editorMode === "set-piece-units";

  const navigate = useNavigate();
  const { setPieceId } = useParams<{ setPieceId?: string }>();

  const selectedMapIdRef = useRef<number | null>(null);
  selectedMapIdRef.current = selectedMapId;

  useEffect(() => {
    cursorRef.current = cursor;
    selectedSetPieceUnitRef.current = selectedSetPieceUnit;
    selectedSetPieceUnitIndexRef.current = selectedSetPieceUnitIndex;
    setPieceUnitsRef.current = setPieceUnits;
  }, [cursor, selectedSetPieceUnit, selectedSetPieceUnitIndex, setPieceUnits]);

  const refreshMaps = useCallback(async () => {
    const mapList = await gameApi.listMaps();
    setMaps(mapList);

    if (mapList.length === 0) {
      setSelectedMapId(null);
      setCurrentMap(null);
      return;
    }

    if (!selectedMapIdRef.current) {
      setSelectedMapId(mapList[0]!.id);
      return;
    }

    const stillExists = mapList.some(map => map.id === selectedMapIdRef.current);
    if (!stillExists) {
      setSelectedMapId(mapList[0]!.id);
    }
  }, []);

  const refreshSetPieces = useCallback(async () => {
    const presets = await gameApi.listSetPieces();
    setSetPieces(presets);
  }, []);

  const loadMap = useCallback(async (mapId: number) => {
    const map = await gameApi.getMap(mapId);
    setCurrentMap(map);
    setHasUnsavedPaint(false);
  }, []);

  useEffect(() => {
    const boot = async () => {
      try {
        const [classData] = await Promise.all([gameApi.listClasses(), refreshMaps(), refreshSetPieces()]);
        setClasses(classData);
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : "Failed to initialize app");
      }
    };

    void boot();
  }, [refreshMaps, refreshSetPieces]);

  useEffect(() => {
    if (!selectedMapId) {
      return;
    }

    void loadMap(selectedMapId).catch(error => {
      setErrorMessage(error instanceof Error ? error.message : "Failed to load map");
    });
  }, [selectedMapId, loadMap]);

  useEffect(() => {
    if (maps.length === 0) {
      setSetPieceMapId("");
      return;
    }

    if (!setPieceMapId || !maps.some(map => String(map.id) === setPieceMapId)) {
      setSetPieceMapId(String(maps[0]!.id));
    }
  }, [maps, setPieceMapId]);

  useEffect(() => {
    if (!selectedMapId) {
      return;
    }

    setSetPieceMapId(String(selectedMapId));
  }, [selectedMapId]);

  useEffect(() => {
    if (!currentMap) {
      return;
    }

    setCursor(previous => ({
      x: Math.max(0, Math.min(currentMap.width - 1, previous.x)),
      y: Math.max(0, Math.min(currentMap.height - 1, previous.y)),
    }));
    setSetPieceUnits(previous =>
      previous.filter(
        placement =>
          placement.x >= 0 &&
          placement.x < currentMap.width &&
          placement.y >= 0 &&
          placement.y < currentMap.height
      )
    );
    setUnitPlacementX(previous => Math.max(0, Math.min(currentMap.width - 1, previous)));
    setUnitPlacementY(previous => Math.max(0, Math.min(currentMap.height - 1, previous)));
  }, [currentMap?.id, currentMap?.width, currentMap?.height]);

  useEffect(() => {
    setUnitPlacementX(cursor.x);
    setUnitPlacementY(cursor.y);
  }, [cursor.x, cursor.y]);

  useEffect(() => {
    if (classes.length === 0) {
      return;
    }

    if (!classes.some(role => role.id === unitPlacementClassId)) {
      setUnitPlacementClassId(classes[0]!.id);
    }
  }, [classes, unitPlacementClassId]);

  useEffect(() => {
    const wsUrl = `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}/ws`;
    const socket = new WebSocket(wsUrl);

    socket.onopen = () => {
    };

    socket.onclose = () => {
    };

    socket.onerror = () => {
    };

    socket.onmessage = event => {
      try {
        const payload = JSON.parse(event.data as string) as { topic: string; payload?: { mapId?: number } };

        if (payload.topic === "map.tiles.updated") {
          const mapId = Number((payload.payload as { mapId?: number })?.mapId);
          if (mapId && mapId === selectedMapIdRef.current) {
            void loadMap(mapId).catch(() => {
              // Ignore transient refresh errors.
            });
          }
        }
      } catch {
        // Ignore non-event payloads.
      }
    };

    return () => {
      socket.close();
    };
  }, [loadMap]);

  const paintTileAt = useCallback(
    (x: number, y: number) => {
      setCurrentMap(previous => {
        if (!previous) {
          return previous;
        }

        const nextTiles = previous.tiles.slice();
        const index = nextTiles.findIndex(tile => tile.x === x && tile.y === y);
        if (index < 0) {
          return previous;
        }

        const existing = nextTiles[index]!;
        if (existing.tileType === paintTileType && existing.elevation === paintElevation) {
          return previous;
        }

        nextTiles[index] = {
          ...existing,
          tileType: paintTileType,
          elevation: paintElevation,
        };

        setHasUnsavedPaint(true);
        return { ...previous, tiles: nextTiles };
      });
    },
    [paintElevation, paintTileType]
  );

  const setSelectedSetPieceUnitWithRef = useCallback(
    (next: { x: number; y: number } | null) => {
      selectedSetPieceUnitRef.current = next;
      setSelectedSetPieceUnit(next);
    },
    []
  );

  const setSelectedSetPieceUnitIndexWithRef = useCallback(
    (next: number | null) => {
      selectedSetPieceUnitIndexRef.current = next;
      setSelectedSetPieceUnitIndex(next);
    },
    []
  );

  const setCursorWithRef = useCallback((next: CursorPosition) => {
    cursorRef.current = next;
    setCursor(next);
  }, []);

  const selectSetPieceUnitByIndex = useCallback(
    (index: number | null, units: SetPieceUnitPlacement[] = setPieceUnitsRef.current) => {
      setSelectedSetPieceUnitIndexWithRef(index);
      if (index === null || index < 0 || index >= units.length) {
        setSelectedSetPieceUnitWithRef(null);
        return;
      }

      const unit = units[index]!;
      setSelectedSetPieceUnitWithRef({ x: unit.x, y: unit.y });
      setUnitPlacementSide(unit.side);
      setUnitPlacementClassId(unit.classId);
      setUnitPlacementX(unit.x);
      setUnitPlacementY(unit.y);
    },
    [
      setSelectedSetPieceUnitIndexWithRef,
      setSelectedSetPieceUnitWithRef,
      setUnitPlacementClassId,
      setUnitPlacementSide,
      setUnitPlacementX,
      setUnitPlacementY,
    ]
  );

  const upsertSetPieceUnit = useCallback(
    (x: number, y: number) => {
      if (!currentMap) {
        return;
      }

      if (x < 0 || y < 0 || x >= currentMap.width || y >= currentMap.height) {
        return;
      }

      const classId = classes.some(role => role.id === unitPlacementClassId)
        ? unitPlacementClassId
        : classes[0]?.id;
      if (!classId) {
        return;
      }

      const previous = setPieceUnitsRef.current;
      const nextPlacement: SetPieceUnitPlacement = { x, y, side: unitPlacementSide, classId };
      const index = previous.findIndex(item => item.x === x && item.y === y);
      if (index < 0) {
        const next = [...previous, nextPlacement];
        setPieceUnitsRef.current = next;
        setSetPieceUnits(next);
        selectSetPieceUnitByIndex(next.length - 1, next);
        return;
      }

      const existing = previous[index]!;
      if (existing.side === nextPlacement.side && existing.classId === nextPlacement.classId) {
        selectSetPieceUnitByIndex(index, previous);
        return;
      }

      const next = previous.slice();
      next[index] = nextPlacement;
      setPieceUnitsRef.current = next;
      setSetPieceUnits(next);
      selectSetPieceUnitByIndex(index, next);
    },
    [classes, currentMap, selectSetPieceUnitByIndex, unitPlacementClassId, unitPlacementSide]
  );

  const insertSetPieceUnit = useCallback(
    (x: number, y: number) => {
      if (!currentMap) {
        return;
      }

      if (x < 0 || y < 0 || x >= currentMap.width || y >= currentMap.height) {
        return;
      }

      const classId = classes.some(role => role.id === unitPlacementClassId)
        ? unitPlacementClassId
        : classes[0]?.id;
      if (!classId) {
        return;
      }

      const previous = setPieceUnitsRef.current;
      const nextPlacement: SetPieceUnitPlacement = { x, y, side: unitPlacementSide, classId };
      const next = [...previous, nextPlacement];
      setPieceUnitsRef.current = next;
      setSetPieceUnits(next);
      selectSetPieceUnitByIndex(next.length - 1, next);
    },
    [classes, currentMap, selectSetPieceUnitByIndex, unitPlacementClassId, unitPlacementSide]
  );

  const updateSetPieceUnitAtIndex = useCallback(
    (index: number, updates: Partial<SetPieceUnitPlacement>) => {
      const previous = setPieceUnitsRef.current;
      if (index < 0 || index >= previous.length) {
        return;
      }

      const next = previous.slice();
      next[index] = {
        ...next[index]!,
        ...updates,
      };
      setPieceUnitsRef.current = next;
      setSetPieceUnits(next);

      if (selectedSetPieceUnitIndexRef.current === index) {
        selectSetPieceUnitByIndex(index, next);
      }
    },
    [selectSetPieceUnitByIndex]
  );

  const setUnitSideAtIndex = useCallback(
    (index: number, side: PlayerSide) => {
      updateSetPieceUnitAtIndex(index, { side });
    },
    [updateSetPieceUnitAtIndex]
  );

  const setUnitClassAtIndex = useCallback(
    (index: number, classId: string) => {
      updateSetPieceUnitAtIndex(index, { classId });
    },
    [updateSetPieceUnitAtIndex]
  );

  const removeSetPieceUnitAtIndex = useCallback(
    (index: number) => {
      const previous = setPieceUnitsRef.current;
      if (index < 0 || index >= previous.length) {
        return;
      }

      const next = previous.filter((_, entryIndex) => entryIndex !== index);
      setPieceUnitsRef.current = next;
      setSetPieceUnits(next);

      const selectedIndex = selectedSetPieceUnitIndexRef.current;
      if (selectedIndex === null) {
        return;
      }

      if (selectedIndex === index) {
        selectSetPieceUnitByIndex(null, next);
        return;
      }

      const normalizedIndex = selectedIndex > index ? selectedIndex - 1 : selectedIndex;
      selectSetPieceUnitByIndex(normalizedIndex, next);
    },
    [selectSetPieceUnitByIndex]
  );

  const removeSetPieceUnitAt = useCallback(
    (x: number, y: number) => {
      const selectedIndex = selectedSetPieceUnitIndexRef.current;
      if (selectedIndex !== null) {
        const selectedUnit = setPieceUnitsRef.current[selectedIndex];
        if (selectedUnit && selectedUnit.x === x && selectedUnit.y === y) {
          removeSetPieceUnitAtIndex(selectedIndex);
          return;
        }
      }

      const previous = setPieceUnitsRef.current;
      let indexToRemove = -1;
      for (let index = previous.length - 1; index >= 0; index -= 1) {
        const unit = previous[index]!;
        if (unit.x === x && unit.y === y) {
          indexToRemove = index;
          break;
        }
      }

      if (indexToRemove >= 0) {
        removeSetPieceUnitAtIndex(indexToRemove);
      }
    },
    [removeSetPieceUnitAtIndex]
  );

  const handleTileAction = useCallback(
    (x: number, y: number) => {
      setCursorWithRef({ x, y });
      if (editorMode === "set-piece-units") {
        upsertSetPieceUnit(x, y);
        return;
      }

      paintTileAt(x, y);
    },
    [editorMode, paintTileAt, setCursorWithRef, upsertSetPieceUnit]
  );

  const clearSelectedSetPieceUnit = useCallback(() => {
    selectSetPieceUnitByIndex(null);
  }, [selectSetPieceUnitByIndex]);

  const moveSelectedUnitTo = useCallback(
    (x: number, y: number) => {
      if (!currentMap) {
        return false;
      }

      const selectedIndex = selectedSetPieceUnitIndexRef.current;
      if (selectedIndex === null) {
        return false;
      }

      const targetX = Math.max(0, Math.min(currentMap.width - 1, x));
      const targetY = Math.max(0, Math.min(currentMap.height - 1, y));

      const previous = setPieceUnitsRef.current;
      const selectedUnit = previous[selectedIndex];
      if (!selectedUnit) {
        selectSetPieceUnitByIndex(null, previous);
        return false;
      }

      const next = previous.slice();
      next[selectedIndex] = { ...selectedUnit, x: targetX, y: targetY };
      setPieceUnitsRef.current = next;
      setSetPieceUnits(next);
      setCursorWithRef({ x: targetX, y: targetY });
      selectSetPieceUnitByIndex(selectedIndex, next);
      return true;
    },
    [currentMap, selectSetPieceUnitByIndex, setCursorWithRef]
  );

  const handleSaveTiles = useCallback(async () => {
    if (!currentMap) {
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);

    try {
      await gameApi.updateTiles(currentMap.id, currentMap.tiles);
      await refreshMaps();
      setHasUnsavedPaint(false);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to save tiles");
    } finally {
      setIsSaving(false);
    }
  }, [currentMap, refreshMaps]);

  useEffect(() => {
    if (!currentMap) {
      return;
    }

    const selectUnitAtCursor = () => {
      const units = setPieceUnitsRef.current;
      let index = -1;
      for (let entryIndex = units.length - 1; entryIndex >= 0; entryIndex -= 1) {
        const unit = units[entryIndex]!;
        if (unit.x === cursorRef.current.x && unit.y === cursorRef.current.y) {
          index = entryIndex;
          break;
        }
      }

      if (index < 0) {
        return null;
      }

      const unit = units[index]!;
      selectSetPieceUnitByIndex(index, units);
      return unit;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement) {
        const tagName = target.tagName.toLowerCase();
        if (target.isContentEditable || tagName === "input" || tagName === "textarea" || tagName === "select") {
          return;
        }
      }

      const shiftArrowAction = shiftArrowToAction(event.key, event.shiftKey);
      if (shiftArrowAction) {
        if (
          isSetPieceMode &&
          selectedSetPieceUnitIndexRef.current !== null &&
          (shiftArrowAction === "tile-prev" || shiftArrowAction === "tile-next")
        ) {
          event.preventDefault();
          if (classes.length === 0) {
            return;
          }

          const selectedIndex = selectedSetPieceUnitIndexRef.current;
          if (selectedIndex === null) {
            return;
          }

          const selectedUnit = setPieceUnitsRef.current[selectedIndex];
          if (!selectedUnit) {
            return;
          }

          const currentClassIndex = classes.findIndex(role => role.id === selectedUnit.classId);
          const baseIndex = currentClassIndex >= 0 ? currentClassIndex : 0;
          const delta = shiftArrowAction === "tile-next" ? 1 : -1;
          const nextIndex = (baseIndex + delta + classes.length) % classes.length;
          const nextClassId = classes[nextIndex]?.id;
          if (!nextClassId) {
            return;
          }

          setUnitClassAtIndex(selectedIndex, nextClassId);
          setUnitPlacementClassId(nextClassId);
          return;
        }

        event.preventDefault();
        setCurrentMap(previous => {
          if (!previous) {
            return previous;
          }

          const nextTiles = previous.tiles.slice();
          const index = nextTiles.findIndex(tile => tile.x === cursorRef.current.x && tile.y === cursorRef.current.y);
          if (index < 0) {
            return previous;
          }

          const existing = nextTiles[index]!;
          let nextTileType = existing.tileType;
          let nextElevation = existing.elevation;

          if (shiftArrowAction === "elevation-up") {
            nextElevation = Math.min(MAX_ELEVATION, existing.elevation + 1);
          } else if (shiftArrowAction === "elevation-down") {
            nextElevation = Math.max(MIN_ELEVATION, existing.elevation - 1);
          } else if (shiftArrowAction === "tile-prev") {
            nextTileType = cycleTileType(existing.tileType, -1);
          } else if (shiftArrowAction === "tile-next") {
            nextTileType = cycleTileType(existing.tileType, 1);
          }

          if (nextTileType === existing.tileType && nextElevation === existing.elevation) {
            return previous;
          }

          nextTiles[index] = {
            ...existing,
            tileType: nextTileType,
            elevation: nextElevation,
          };

          setHasUnsavedPaint(true);
          return { ...previous, tiles: nextTiles };
        });
        return;
      }

      if (isSetPieceMode && event.key.toLowerCase() === "m") {
        event.preventDefault();
        const selectedIndex = selectedSetPieceUnitIndexRef.current;
        if (selectedIndex === null) {
          return;
        }

        const selectedUnit = setPieceUnitsRef.current[selectedIndex];
        if (!selectedUnit) {
          return;
        }

        const nextSide: PlayerSide = selectedUnit.side === "player1" ? "player2" : "player1";
        setUnitSideAtIndex(selectedIndex, nextSide);
        setUnitPlacementSide(nextSide);
        return;
      }

      const terrain = hotkeyToTileType(event.key);
      if (terrain) {
        event.preventDefault();
        setPaintTileType(terrain);
        return;
      }

      const elevationDelta = hotkeyToElevationDelta(event.key);
      if (elevationDelta !== 0) {
        event.preventDefault();
        setPaintElevation(previous =>
          Math.max(MIN_ELEVATION, Math.min(MAX_ELEVATION, previous + elevationDelta))
        );
        return;
      }

      if (isSetPieceMode && event.key.toLowerCase() === "n") {
        event.preventDefault();
        insertSetPieceUnit(cursorRef.current.x, cursorRef.current.y);
        return;
      }

      const moved = moveCursorByKey(cursorRef.current, currentMap.width, currentMap.height, event.key);
      if (moved) {
        event.preventDefault();
        if (selectedSetPieceUnitIndexRef.current !== null) {
          moveSelectedUnitTo(moved.x, moved.y);
        } else {
          setCursorWithRef(moved);
        }
        return;
      }

      if (isPaintHotkey(event.key)) {
        event.preventDefault();
        if (editorMode === "set-piece-units") {
          const paintAction = resolveSetPiecePaintHotkeyAction(selectedSetPieceUnitIndexRef.current !== null);
          if (paintAction === "clear-selection") {
            clearSelectedSetPieceUnit();
            return;
          }

          const unit = selectUnitAtCursor();
          if (!unit) {
            upsertSetPieceUnit(cursorRef.current.x, cursorRef.current.y);
          }
        } else {
          paintTileAt(cursorRef.current.x, cursorRef.current.y);
        }
        return;
      }

      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        if (!isSetPieceMode) {
          return;
        }

        const selectedIndex = selectedSetPieceUnitIndexRef.current;
        if (selectedIndex !== null) {
          removeSetPieceUnitAtIndex(selectedIndex);
          return;
        }

        const units = setPieceUnitsRef.current;
        for (let entryIndex = units.length - 1; entryIndex >= 0; entryIndex -= 1) {
          const unit = units[entryIndex]!;
          if (unit.x === cursorRef.current.x && unit.y === cursorRef.current.y) {
            removeSetPieceUnitAtIndex(entryIndex);
            break;
          }
        }
        return;
      }

      if (event.key === "Escape") {
        clearSelectedSetPieceUnit();
        return;
      }

      if (isSaveHotkey(event.key) && hasUnsavedPaint && !isSaving) {
        event.preventDefault();
        void handleSaveTiles();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [
    clearSelectedSetPieceUnit,
    cursor,
    currentMap,
    isSetPieceMode,
    editorMode,
    handleSaveTiles,
    hasUnsavedPaint,
    isSaving,
    classes,
    insertSetPieceUnit,
    moveSelectedUnitTo,
    paintTileAt,
    setUnitPlacementClassId,
    setUnitPlacementSide,
    setUnitClassAtIndex,
    setUnitSideAtIndex,
    setCursorWithRef,
    selectSetPieceUnitByIndex,
    removeSetPieceUnitAtIndex,
    upsertSetPieceUnit,
  ]);

  const handleCreateMap = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const width = Number(mapWidth);
    const height = Number(mapHeight);
    const defaultElevation = Number(mapDefaultElevation);

    if (!Number.isInteger(width) || !Number.isInteger(height)) {
      setErrorMessage("Width and height must be integers");
      return;
    }
    if (!Number.isInteger(defaultElevation) || defaultElevation < MIN_ELEVATION || defaultElevation > MAX_ELEVATION) {
      setErrorMessage(`Default elevation must be an integer between ${MIN_ELEVATION} and ${MAX_ELEVATION}`);
      return;
    }

    setIsCreating(true);
    setErrorMessage(null);

    try {
      const created = await gameApi.createMap({
        name: mapName.trim() || "Untitled Map",
        width,
        height,
        defaultTileType: "grass",
        defaultElevation,
      });

      await refreshMaps();
      setSelectedMapId(created.id);
      setCurrentMap(created);
      setHasUnsavedPaint(false);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to create map");
    } finally {
      setIsCreating(false);
    }
  };

  const handleCreateSetPiece = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const mapId = Number(setPieceMapId);

    if (!Number.isInteger(mapId) || mapId <= 0) {
      setErrorMessage("Select a valid map for the set piece");
      return;
    }
    if (currentMap && mapId !== currentMap.id && setPieceUnits.length > 0) {
      setErrorMessage("Unit placements are tied to the active map. Select the same map before saving this set piece.");
      return;
    }

    setIsCreatingSetPiece(true);
    setErrorMessage(null);

    try {
      if (setPieceId) {
        const resolvedSetPieceId = Number(setPieceId);
        if (!Number.isInteger(resolvedSetPieceId) || resolvedSetPieceId <= 0) {
          setErrorMessage("Invalid set piece id");
          return;
        }

        await gameApi.updateSetPiece(resolvedSetPieceId, {
          name: setPieceName.trim() || "Untitled Set Piece",
          playerOneName: setPiecePlayerOne.trim() || "Player 1",
          playerTwoName: setPiecePlayerTwo.trim() || "Player 2",
          mapId,
          unitPlacements: setPieceUnits,
        });
      } else {
        const created = await gameApi.createSetPiece({
          name: setPieceName.trim() || "Untitled Set Piece",
          playerOneName: setPiecePlayerOne.trim() || "Player 1",
          playerTwoName: setPiecePlayerTwo.trim() || "Player 2",
          mapId,
          unitPlacements: setPieceUnits,
        });
        navigate(`/set-piece/${created.id}/editor`);
      }

      await refreshSetPieces();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to create set piece");
    } finally {
      setIsCreatingSetPiece(false);
    }
  };

  useEffect(() => {
    if (!setPieceId) {
      return;
    }

    if (isResumingSetPiece || isCreatingSetPiece) {
      return;
    }

    if (skipNextAutoSaveRef.current) {
      skipNextAutoSaveRef.current = false;
      return;
    }

    const resolvedSetPieceId = Number(setPieceId);
    const mapId = Number(setPieceMapId);
    if (!Number.isInteger(resolvedSetPieceId) || resolvedSetPieceId <= 0) {
      return;
    }
    if (!Number.isInteger(mapId) || mapId <= 0) {
      return;
    }

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(() => {
      void gameApi
        .updateSetPiece(resolvedSetPieceId, {
          name: setPieceName.trim() || "Untitled Set Piece",
          playerOneName: setPiecePlayerOne.trim() || "Player 1",
          playerTwoName: setPiecePlayerTwo.trim() || "Player 2",
          mapId,
          unitPlacements: setPieceUnitsRef.current,
        })
        .catch(error => {
          setErrorMessage(error instanceof Error ? error.message : "Failed to auto-save set piece");
        });
    }, 120);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [
    isCreatingSetPiece,
    isResumingSetPiece,
    setPieceId,
    setPieceMapId,
    setPieceName,
    setPiecePlayerOne,
    setPiecePlayerTwo,
    setPieceUnits,
  ]);

  useEffect(() => {
    if (!selectedSetPieceUnit) {
      return;
    }

    setCursorWithRef({ x: selectedSetPieceUnit.x, y: selectedSetPieceUnit.y });
  }, [selectedSetPieceUnit, setCursorWithRef]);

  useEffect(() => {
    if (selectedSetPieceUnitIndex === null) {
      return;
    }

    if (selectedSetPieceUnitIndex < 0 || selectedSetPieceUnitIndex >= setPieceUnits.length) {
      selectSetPieceUnitByIndex(null, setPieceUnits);
      return;
    }

    const selectedUnit = setPieceUnits[selectedSetPieceUnitIndex];
    if (!selectedUnit) {
      selectSetPieceUnitByIndex(null, setPieceUnits);
      return;
    }

    if (!selectedSetPieceUnit || selectedSetPieceUnit.x !== selectedUnit.x || selectedSetPieceUnit.y !== selectedUnit.y) {
      selectSetPieceUnitByIndex(selectedSetPieceUnitIndex, setPieceUnits);
    }
  }, [selectedSetPieceUnit, selectedSetPieceUnitIndex, setPieceUnits, selectSetPieceUnitByIndex]);

  const assignSideToSelectedUnit = useCallback(
    (side: PlayerSide) => {
      const selectedIndex = selectedSetPieceUnitIndexRef.current;
      if (selectedIndex === null) {
        return;
      }

      setUnitSideAtIndex(selectedIndex, side);
      setUnitPlacementSide(side);
    },
    [setUnitSideAtIndex]
  );

  const assignClassToSelectedUnit = useCallback(
    (classId: string) => {
      const selectedIndex = selectedSetPieceUnitIndexRef.current;
      if (selectedIndex === null) {
        return;
      }

      setUnitClassAtIndex(selectedIndex, classId);
      setUnitPlacementClassId(classId);
    },
    [setUnitClassAtIndex]
  );

  useEffect(() => {
    if (editorMode === "terrain") {
      clearSelectedSetPieceUnit();
    }
  }, [clearSelectedSetPieceUnit, editorMode]);

  const loadSetPieceForEditor = useCallback(async (resolvedSetPieceId: number) => {
    setIsResumingSetPiece(true);
    setErrorMessage(null);

    try {
      const setPiece = await gameApi.getSetPiece(resolvedSetPieceId);
      setSetPieceName(setPiece.name);
      setSetPiecePlayerOne(setPiece.playerOneName);
      setSetPiecePlayerTwo(setPiece.playerTwoName);
      setSetPieceMapId(String(setPiece.mapId));
      setSetPieceUnits(setPiece.unitPlacements);
      setPieceUnitsRef.current = setPiece.unitPlacements;
      setUnitPlacementX(0);
      setUnitPlacementY(0);
      setEditorMode("set-piece-units");

      if (setPiece.unitPlacements.length > 0) {
        const firstUnit = setPiece.unitPlacements[0];
        if (firstUnit) {
          setCursorWithRef({ x: firstUnit.x, y: firstUnit.y });
          selectSetPieceUnitByIndex(0, setPiece.unitPlacements);
        }
      } else {
        setCursorWithRef({ x: 0, y: 0 });
        selectSetPieceUnitByIndex(null, setPiece.unitPlacements);
      }

      setSelectedMapId(setPiece.mapId);
      await loadMap(setPiece.mapId);
      setHasUnsavedPaint(false);
      skipNextAutoSaveRef.current = true;
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to load set piece");
    } finally {
      setIsResumingSetPiece(false);
    }
  }, [loadMap, selectSetPieceUnitByIndex, setCursorWithRef]);

  const resetSetPieceEditorToNew = useCallback(() => {
    setSetPieceName("Skirmish Set Piece");
    setSetPiecePlayerOne("Player 1");
    setSetPiecePlayerTwo("Player 2");
    setSetPieceUnits([]);
    setPieceUnitsRef.current = [];
    selectSetPieceUnitByIndex(null, []);
    setUnitPlacementSide("player1");
    setUnitPlacementClassId(classes[0]?.id ?? "knight");
    setUnitPlacementX(0);
    setUnitPlacementY(0);
    setIsResumingSetPiece(false);

    if (maps.length > 0) {
      const mapId = selectedMapId ?? maps[0]!.id;
      setSetPieceMapId(String(mapId));
      setCursorWithRef({ x: 0, y: 0 });
    } else {
      setSetPieceMapId("");
      setCursorWithRef({ x: 0, y: 0 });
    }
  }, [classes, maps, selectedMapId, selectSetPieceUnitByIndex, setCursorWithRef]);

  useEffect(() => {
    if (!setPieceId) {
      resetSetPieceEditorToNew();
      return;
    }

    const resolvedSetPieceId = Number(setPieceId);
    if (!Number.isInteger(resolvedSetPieceId) || resolvedSetPieceId <= 0) {
      setErrorMessage("Invalid set piece id in URL");
      return;
    }

    void loadSetPieceForEditor(resolvedSetPieceId);
  }, [loadSetPieceForEditor, resetSetPieceEditorToNew, setPieceId]);

  const handleResumeSetPiece = useCallback((id: number) => {
    navigate(`/set-piece/${id}/editor`);
  }, [navigate]);

  const handlePlaySetPiece = useCallback(
    async (id: number) => {
      setLaunchingSetPieceId(id);
      setErrorMessage(null);
      try {
        const match = await battleApi.createBattleMatch(id);
        navigate(`/battle/${match.id}?player=1`);
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : "Failed to launch battle");
      } finally {
        setLaunchingSetPieceId(null);
      }
    },
    [navigate]
  );

  const handleAddUnitAtPosition = (x: number, y: number) => {
    if (!currentMap) {
      return;
    }

    const nextX = Math.max(0, Math.min(currentMap.width - 1, Math.floor(x)));
    const nextY = Math.max(0, Math.min(currentMap.height - 1, Math.floor(y)));
    setCursorWithRef({ x: nextX, y: nextY });
    upsertSetPieceUnit(nextX, nextY);
  };

  const sideUnitCounts = useMemo(
    () =>
      setPieceUnits.reduce(
        (totals, item) => {
          totals[item.side] += 1;
          return totals;
        },
        { player1: 0, player2: 0 } as Record<PlayerSide, number>
      ),
    [setPieceUnits]
  );

  const sortedSetPieceUnits = useMemo(
    () =>
      setPieceUnits
        .map((unit, index) => ({
          ...unit,
          index,
        }))
        .sort((left, right) => {
        if (left.side !== right.side) {
          return left.side.localeCompare(right.side);
        }
        if (left.y !== right.y) {
          return left.y - right.y;
        }
        if (left.x !== right.x) {
          return left.x - right.x;
        }
        return left.index - right.index;
      }),
    [setPieceUnits]
  );

  const cursorUnitPlacement = useMemo(() => {
    for (let index = setPieceUnits.length - 1; index >= 0; index -= 1) {
      const unit = setPieceUnits[index]!;
      if (unit.x === cursor.x && unit.y === cursor.y) {
        return unit;
      }
    }
    return null;
  }, [cursor.x, cursor.y, setPieceUnits]);
  const selectedUnitPlacement =
    selectedSetPieceUnitIndex !== null ? setPieceUnits[selectedSetPieceUnitIndex] ?? null : null;
  const cursorTile = currentMap?.tiles.find(tile => tile.x === cursor.x && tile.y === cursor.y) ?? null;
  const isTerrainMode = editorMode === "terrain";

  return (
    <main className="h-screen overflow-hidden bg-slate-950 text-slate-100">
      <div className="mx-auto grid h-full w-full gap-1 px-1 py-1 xl:grid-cols-[minmax(0,6fr)_minmax(260px,1fr)]">
        <Card className="h-full min-h-0 gap-2 border-0 bg-transparent shadow-none text-slate-100 xl:col-start-1 xl:row-start-1">
          <CardHeader className="space-y-1 px-3 pb-2">
            <CardTitle className="text-2xl">{currentMap ? currentMap.name : "No map selected"}</CardTitle>
            <CardDescription className="sr-only">Map preview</CardDescription>
            {currentMap ? (
              <p className="text-xs text-slate-300">
                ({cursor.x}, {cursor.y}) · {cursorTile?.tileType ?? "n/a"} · {cursorTile?.elevation ?? "n/a"} ·{" "}
                {cursorUnitPlacement
                  ? `${SIDE_LABELS[cursorUnitPlacement.side]} ${cursorUnitPlacement.classId}`
                  : "none"}
              </p>
            ) : null}
          </CardHeader>
          <CardContent className="h-full min-h-0 px-2 pb-2">
            {currentMap ? (
              <MapCanvas
                width={currentMap.width}
                height={currentMap.height}
                tiles={currentMap.tiles}
                unitPlacements={setPieceUnits}
                tileArtStyle={tileVisualStyle}
                cursor={cursor}
                selectedSetPieceUnitIndex={selectedSetPieceUnitIndex}
                onTileAction={handleTileAction}
              />
            ) : (
              <div className="flex h-full min-h-0 items-center justify-center rounded-xl border border-dashed border-slate-700 text-slate-400">
                Create or choose a map to begin.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="max-h-full min-w-0 gap-2 overflow-y-auto overflow-x-hidden border-0 bg-transparent shadow-none text-slate-100 xl:col-start-2 xl:row-start-1">
          <CardHeader className="space-y-1 px-3 pb-2">
            <CardTitle className="text-lg">Editor Controls</CardTitle>
            <CardDescription className="sr-only">Map and set piece controls</CardDescription>
          </CardHeader>
          <CardContent className="min-w-0 space-y-3 px-3 text-xs">
            <details className="rounded border border-slate-700 bg-slate-950/60 p-2" open>
              <summary className="cursor-pointer text-sm font-semibold text-slate-100">Map</summary>
              <div className="mt-2 space-y-3">
            <section className="space-y-1.5">
              <label className="font-medium text-slate-300" htmlFor="map-select">
                Active Map
              </label>
              <select
                id="map-select"
                className="w-full rounded-md border border-slate-600 bg-slate-950 px-2 py-1.5 text-sm"
                value={selectedMapId ?? ""}
                onChange={event => {
                  const value = Number(event.target.value);
                  if (Number.isFinite(value)) {
                    setSelectedMapId(value);
                    setSetPieceMapId(String(value));
                    return;
                  }

                  setSelectedMapId(null);
                }}
              >
                {maps.length === 0 ? <option value="">No maps available</option> : null}
                {maps.map(map => (
                  <option key={map.id} value={map.id}>
                    {map.name} ({map.width}x{map.height})
                  </option>
                ))}
              </select>
            </section>

            <section className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="font-medium text-slate-300">Mode</span>
                <select
                  className="w-full rounded-md border border-slate-600 bg-slate-950 px-2 py-1.5 text-sm"
                  value={editorMode}
                  onChange={event => setEditorMode(event.target.value as EditorMode)}
                >
                  <option value="terrain">Terrain Paint</option>
                  <option value="set-piece-units">Set Piece Units</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-medium text-slate-300">Tile Art</span>
                <select
                  id="tile-visual-style"
                  className="w-full rounded-md border border-slate-600 bg-slate-950 px-2 py-1.5 text-sm"
                  value={tileVisualStyle}
                  onChange={event => setTileVisualStyle(event.target.value as TileVisualStyle)}
                >
                  <option value="flat">Flat</option>
                  <option value="pixel">Pixel</option>
                  <option value="painted">Painted</option>
                </select>
              </label>
            </section>

            {isTerrainMode ? (
              <section className="space-y-1.5">
                <p className="font-medium text-slate-300">Terrain Brush</p>
                <div className="grid grid-cols-5 gap-1">
                  {TILE_TYPES.map(type => (
                    <Button
                      key={type}
                      type="button"
                      size="sm"
                      variant={paintTileType === type ? "default" : "secondary"}
                      className={`h-8 px-1 text-[11px] ${paintTileType === type ? "bg-emerald-600 hover:bg-emerald-500" : "bg-slate-800 hover:bg-slate-700"}`}
                      onClick={() => setPaintTileType(type)}
                    >
                      {TILE_LABELS[type]}
                    </Button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={MIN_ELEVATION}
                    max={MAX_ELEVATION}
                    step={1}
                    value={paintElevation}
                    onChange={event => setPaintElevation(Number(event.target.value))}
                    className="w-full"
                  />
                  <Input
                    type="number"
                    min={MIN_ELEVATION}
                    max={MAX_ELEVATION}
                    value={paintElevation}
                    onChange={event => {
                      const value = Number(event.target.value);
                      if (!Number.isFinite(value)) {
                        return;
                      }

                      setPaintElevation(Math.max(MIN_ELEVATION, Math.min(MAX_ELEVATION, Math.floor(value))));
                    }}
                    className="h-8 w-16 border-slate-600 bg-slate-950 text-xs"
                  />
                </div>
              </section>
            ) : (
              <section className="rounded border border-slate-700 bg-slate-950/60 p-2 text-[11px] text-slate-300">
                <p className="font-semibold text-slate-200">Placement Summary</p>
                <p>Selected: {selectedSetPieceUnit ? `${selectedSetPieceUnit.x}, ${selectedSetPieceUnit.y}` : "none"}</p>
                <p>
                  Selected Unit:{" "}
                  {selectedUnitPlacement
                    ? `${SIDE_LABELS[selectedUnitPlacement.side]} ${selectedUnitPlacement.classId}`
                    : "none"}
                </p>
                <p>Cursor: {cursor.x}, {cursor.y}</p>
                <p>
                  Team counts: P1 {sideUnitCounts.player1} / P2 {sideUnitCounts.player2}
                </p>
                {selectedUnitPlacement ? (
                  <>
                    <div className="mt-1.5 flex gap-1">
                      <button
                        type="button"
                        className={`h-6 flex-1 rounded border ${getSideButtonClass("player1", selectedUnitPlacement.side === "player1")}`}
                        onClick={() => assignSideToSelectedUnit("player1")}
                      >
                        Assign to P1
                      </button>
                      <button
                        type="button"
                        className={`h-6 flex-1 rounded border ${getSideButtonClass("player2", selectedUnitPlacement.side === "player2")}`}
                        onClick={() => assignSideToSelectedUnit("player2")}
                      >
                        Assign to P2
                      </button>
                    </div>
                    <label className="mt-1.5 block">
                      <span className="text-[11px] text-slate-300">Selected Unit Class</span>
                      <select
                        className="mt-1 h-7 w-full rounded-md border border-slate-600 bg-slate-950 px-2 text-xs"
                        value={selectedUnitPlacement.classId}
                        onChange={event => assignClassToSelectedUnit(event.target.value)}
                      >
                        {classes.map(role => (
                          <option key={`selected-unit-class-${role.id}`} value={role.id}>
                            {role.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </>
                ) : null}
              </section>
            )}

            {isTerrainMode ? (
              <section className="space-y-1.5 border-t border-slate-700 pt-3">
                <p className="font-medium text-slate-300">Create Map</p>
                <form onSubmit={handleCreateMap} className="space-y-1.5">
                  <Input
                    value={mapName}
                    onChange={event => setMapName(event.target.value)}
                    placeholder="Map name"
                    className="h-8 border-slate-600 bg-slate-950 text-sm"
                  />
                  <div className="grid grid-cols-3 gap-1.5">
                    <Input
                      type="number"
                      min={4}
                      max={40}
                      value={mapWidth}
                      onChange={event => setMapWidth(event.target.value)}
                      className="h-8 border-slate-600 bg-slate-950 text-xs"
                    />
                    <Input
                      type="number"
                      min={4}
                      max={40}
                      value={mapHeight}
                      onChange={event => setMapHeight(event.target.value)}
                      className="h-8 border-slate-600 bg-slate-950 text-xs"
                    />
                    <Input
                      id="map-default-elevation"
                      type="number"
                      min={MIN_ELEVATION}
                      max={MAX_ELEVATION}
                      value={mapDefaultElevation}
                      onChange={event => setMapDefaultElevation(event.target.value)}
                      className="h-8 border-slate-600 bg-slate-950 text-xs"
                    />
                  </div>
                  <Button type="submit" className="h-8 w-full text-xs" disabled={isCreating}>
                    {isCreating ? "Creating..." : "Create Map"}
                  </Button>
                </form>
              </section>
            ) : null}

            <section className="space-y-1.5 border-t border-slate-700 pt-3">
              <Button
                type="button"
                className="h-8 w-full bg-cyan-600 text-xs hover:bg-cyan-500"
                onClick={handleSaveTiles}
                disabled={!isTerrainMode || !currentMap || !hasUnsavedPaint || isSaving}
              >
                {isSaving ? "Saving..." : "Save Terrain"}
              </Button>
              {errorMessage ? <p className="text-xs text-rose-300">{errorMessage}</p> : null}
            </section>
              </div>
            </details>
            <details className="rounded border border-slate-700 bg-slate-950/60 p-2" open>
              <summary className="cursor-pointer text-sm font-semibold text-slate-100">Set Piece</summary>
              <div className="mt-2 min-w-0 space-y-2">
              <form onSubmit={handleCreateSetPiece} className="min-w-0 space-y-2">
                <div className="grid grid-cols-2 gap-1.5">
                  <Input
                    value={setPieceName}
                    onChange={event => setSetPieceName(event.target.value)}
                    placeholder="Set piece name"
                    className="col-span-2 h-8 border-slate-600 bg-slate-950 text-sm"
                  />
                  <Input
                    value={setPiecePlayerOne}
                    onChange={event => setSetPiecePlayerOne(event.target.value)}
                    placeholder="Player 1 name"
                    className="h-8 border-slate-600 bg-slate-950 text-xs"
                  />
                  <Input
                    value={setPiecePlayerTwo}
                    onChange={event => setSetPiecePlayerTwo(event.target.value)}
                    placeholder="Player 2 name"
                    className="h-8 border-slate-600 bg-slate-950 text-xs"
                  />
                </div>
                <select
                  className="h-8 w-full rounded-md border border-slate-600 bg-slate-950 px-2 py-1.5 text-xs"
                  value={setPieceMapId}
                  onChange={event => setSetPieceMapId(event.target.value)}
                  disabled={maps.length === 0}
                >
                  {maps.length === 0 ? <option value="">No maps available</option> : null}
                  {maps.map(map => (
                    <option key={`set-piece-map-${map.id}`} value={map.id}>
                      {map.name} ({map.width}x{map.height})
                    </option>
                  ))}
                </select>

                <div className="rounded border border-slate-700 bg-slate-950/70 p-2">
                  <div className="grid gap-1.5">
                    <div className="space-y-1">
                      <span className="text-[11px] text-slate-300">Placement Side</span>
                      <div className="grid grid-cols-2 gap-1">
                        <button
                          type="button"
                          className={`rounded border px-2 py-1 text-[11px] ${getSideButtonClass("player1", unitPlacementSide === "player1")}`}
                          onClick={() => setUnitPlacementSide("player1")}
                        >
                          Player 1
                        </button>
                        <button
                          type="button"
                          className={`rounded border px-2 py-1 text-[11px] ${getSideButtonClass("player2", unitPlacementSide === "player2")}`}
                          onClick={() => setUnitPlacementSide("player2")}
                        >
                          Player 2
                        </button>
                      </div>
                    </div>
                    <label className="space-y-1">
                      <span className="text-[11px] text-slate-300">Class</span>
                      <select
                        className="h-8 w-full rounded-md border border-slate-600 bg-slate-950 px-2 py-1 text-xs"
                        value={unitPlacementClassId}
                        onChange={event => setUnitPlacementClassId(event.target.value)}
                      >
                        {classes.map(role => (
                          <option key={`unit-class-${role.id}`} value={role.id}>
                            {role.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <Input
                        type="number"
                        min={0}
                        max={currentMap ? currentMap.width - 1 : 0}
                        value={unitPlacementX}
                        onChange={event => setUnitPlacementX(Math.max(0, Number(event.target.value) || 0))}
                        className="h-8 border-slate-600 bg-slate-950 text-xs"
                      />
                      <Input
                        type="number"
                        min={0}
                        max={currentMap ? currentMap.height - 1 : 0}
                        value={unitPlacementY}
                        onChange={event => setUnitPlacementY(Math.max(0, Number(event.target.value) || 0))}
                        className="h-8 border-slate-600 bg-slate-950 text-xs"
                      />
                    </div>
                  </div>

                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      className="h-8 bg-emerald-600 text-[11px] hover:bg-emerald-500"
                      onClick={() => handleAddUnitAtPosition(cursor.x, cursor.y)}
                    >
                      Set Cursor
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      className="h-8 bg-emerald-700 text-[11px] hover:bg-emerald-600"
                      onClick={() => handleAddUnitAtPosition(unitPlacementX, unitPlacementY)}
                    >
                      Set X/Y
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="h-8 bg-slate-800 text-[11px] hover:bg-slate-700"
                      onClick={() => removeSetPieceUnitAt(cursor.x, cursor.y)}
                      disabled={!cursorUnitPlacement}
                    >
                      Clear Cursor
                    </Button>
                  </div>
                  <div className="mt-2 grid gap-2 text-[11px] text-slate-300">
                    <p>
                      P1: {sideUnitCounts.player1} · P2: {sideUnitCounts.player2}
                    </p>
                    <p>
                      {selectedSetPieceUnit
                        ? `Selected ${selectedSetPieceUnit.x}, ${selectedSetPieceUnit.y}`
                        : "No unit selected"}
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="h-7 w-full bg-slate-800 px-2 text-[11px] hover:bg-slate-700"
                      onClick={() => {
                        setSetPieceUnits([]);
                        setPieceUnitsRef.current = [];
                        selectSetPieceUnitByIndex(null, []);
                      }}
                      disabled={setPieceUnits.length === 0}
                    >
                      Clear All
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="h-7 w-full bg-slate-800 px-2 text-[11px] hover:bg-slate-700"
                      onClick={clearSelectedSetPieceUnit}
                      disabled={!selectedSetPieceUnit}
                    >
                      Clear Selection
                    </Button>
                    </div>
                  </div>
                </div>

                  <div className="max-h-44 w-full overflow-x-auto overflow-y-auto rounded border border-slate-700 bg-slate-950/70">
                  <table className="min-w-[360px] w-full text-left text-[11px]">
                    <thead className="sticky top-0 bg-slate-900/95 text-slate-300">
                      <tr>
                        <th className="px-2 py-1">Side</th>
                        <th className="px-2 py-1">Class</th>
                        <th className="px-2 py-1">Pos</th>
                        <th className="px-2 py-1 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                    {sortedSetPieceUnits.map(unit => (
                        <tr
                          key={`${unit.x}-${unit.y}-${unit.index}`}
                          className={`cursor-pointer border-t border-slate-800 ${selectedSetPieceUnitIndex === unit.index ? "bg-slate-800/70" : ""}`}
                          onClick={() => selectSetPieceUnitByIndex(unit.index)}
                        >
                          <td className="px-2 py-1">
                            <div className="space-y-1">
                              <div className="rounded-md border border-slate-700 bg-slate-900/60 px-2 py-1 text-[10px] uppercase text-slate-200">
                                {SIDE_SHORT_LABELS[unit.side]}
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  className={`h-6 flex-1 rounded border text-[10px] ${getSideButtonClass(
                                    "player1",
                                    unit.side === "player1"
                                  )}`}
                                  onClick={event => {
                                    event.stopPropagation();
                                    setUnitSideAtIndex(unit.index, "player1");
                                  }}
                                >
                                  P1
                                </button>
                                <button
                                  type="button"
                                  className={`h-6 flex-1 rounded border text-[10px] ${getSideButtonClass(
                                    "player2",
                                    unit.side === "player2"
                                  )}`}
                                  onClick={event => {
                                    event.stopPropagation();
                                    setUnitSideAtIndex(unit.index, "player2");
                                  }}
                                >
                                  P2
                                </button>
                              </div>
                            </div>
                          </td>
                          <td className="px-2 py-1 text-slate-200">{unit.classId}</td>
                          <td className="px-2 py-1 text-slate-300">
                            ({unit.x}, {unit.y})
                          </td>
                          <td className="px-2 py-1 text-right">
                            <button
                              type="button"
                              className="mr-2 text-slate-300 hover:text-slate-100"
                              onClick={event => {
                                event.stopPropagation();
                                removeSetPieceUnitAtIndex(unit.index);
                              }}
                            >
                              remove
                            </button>
                            <button
                              type="button"
                              className="text-cyan-300 hover:text-cyan-200"
                              onClick={event => {
                                event.stopPropagation();
                                selectSetPieceUnitByIndex(unit.index);
                              }}
                            >
                              select
                            </button>
                          </td>
                        </tr>
                      ))}
                      {sortedSetPieceUnits.length === 0 ? (
                        <tr>
                          <td className="px-2 py-2 text-slate-500" colSpan={4}>
                            No units placed yet.
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>

              </form>
              {setPieceId && Number.isFinite(Number(setPieceId)) ? (
                <Button
                  type="button"
                  className="h-8 w-full bg-emerald-700 text-xs hover:bg-emerald-600"
                  disabled={launchingSetPieceId === Number(setPieceId)}
                  onClick={() => {
                    void handlePlaySetPiece(Number(setPieceId));
                  }}
                >
                  {launchingSetPieceId === Number(setPieceId) ? "Starting..." : "Play Current Set Piece"}
                </Button>
              ) : null}

              <details className="border-t border-slate-700 pt-2">
                <summary className="cursor-pointer pb-1 text-[11px] font-medium text-slate-300">
                  Saved Presets ({setPieces.length})
                </summary>
                <ul className="max-h-40 space-y-1 overflow-auto text-[11px]">
                  {setPieces.map(item => (
                    <li key={item.id} className="rounded border border-slate-700 bg-slate-950/80 p-1.5">
                      <p className="font-semibold text-emerald-300">{item.name}</p>
                      <p className="text-slate-300">
                        {item.playerOneName} vs {item.playerTwoName}
                      </p>
                      <p className="text-slate-400">
                        {item.mapName} · Units {item.unitCount}
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        className="mt-1 h-7 bg-cyan-700 text-[11px] hover:bg-cyan-600"
                        onClick={() => void handleResumeSetPiece(item.id)}
                        disabled={isResumingSetPiece}
                      >
                        {isResumingSetPiece ? "Loading..." : "Resume Edit"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="mt-1 ml-1 h-7 bg-emerald-700 text-[11px] hover:bg-emerald-600"
                        disabled={launchingSetPieceId === item.id}
                        onClick={() => void handlePlaySetPiece(item.id)}
                      >
                        {launchingSetPieceId === item.id ? "Starting..." : "Play"}
                      </Button>
                    </li>
                  ))}
                  {setPieces.length === 0 ? <li className="text-slate-400">No set pieces created yet.</li> : null}
                </ul>
              </details>
              </div>
            </details>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
