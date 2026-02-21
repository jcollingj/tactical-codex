import { beforeEach, describe, expect, test } from "bun:test";
import {
  createMap,
  createBattleMatch,
  createSetPiece,
  getBattleMatch,
  listBattleEvents,
  getMapById,
  submitBattleCommand,
  listClassesWithAbilities,
  listMaps,
  listSetPieces,
  resetDatabaseForTests,
  upsertMapTiles,
} from "./db";

beforeEach(() => {
  resetDatabaseForTests();
});

describe("database layer", () => {
  test("seeds starter classes with at least two abilities each", () => {
    const classes = listClassesWithAbilities();
    expect(classes.map(item => item.id).sort()).toEqual(["archer", "knight", "mage"]);

    for (const classDefinition of classes) {
      expect(classDefinition.abilities.length).toBeGreaterThanOrEqual(2);
    }
  });

  test("creates a map with full default tile and elevation coverage", () => {
    const created = createMap({
      name: "Test Field",
      width: 5,
      height: 4,
      defaultTileType: "forest",
      defaultElevation: 4,
    });

    expect(created.name).toBe("Test Field");
    expect(created.tiles).toHaveLength(20);
    expect(created.tiles.every(tile => tile.tileType === "forest")).toBe(true);
    expect(created.tiles.every(tile => tile.elevation === 4)).toBe(true);
  });

  test("upserts only targeted tiles while preserving the rest", () => {
    const created = createMap({
      name: "Paintable",
      width: 4,
      height: 4,
      defaultTileType: "grass",
      defaultElevation: 0,
    });

    upsertMapTiles(created.id, [
      { x: 0, y: 0, tileType: "water", elevation: 0 },
      { x: 2, y: 1, tileType: "mountain", elevation: 3 },
    ]);

    const loaded = getMapById(created.id);
    expect(loaded).not.toBeNull();

    const tilesByKey = new Map((loaded?.tiles ?? []).map(tile => [`${tile.x}:${tile.y}`, tile]));
    expect(tilesByKey.get("0:0")?.tileType).toBe("water");
    expect(tilesByKey.get("2:1")?.tileType).toBe("mountain");
    expect(tilesByKey.get("2:1")?.elevation).toBe(3);
    expect(tilesByKey.get("1:1")?.tileType).toBe("grass");
  });

  test("lists starter map after reset", () => {
    const maps = listMaps();
    expect(maps.length).toBeGreaterThanOrEqual(1);
    expect(maps.some(map => map.name === "Frontier Plain")).toBe(true);
  });

  test("creates set piece with player names and a frozen map snapshot", () => {
    const createdMap = createMap({
      name: "Preset Arena",
      width: 4,
      height: 4,
      defaultTileType: "grass",
      defaultElevation: 0,
    });

    upsertMapTiles(createdMap.id, [{ x: 1, y: 1, tileType: "mountain", elevation: 6 }]);

    const setPiece = createSetPiece({
      name: "Knight Duel",
      playerOneName: "Player 1",
      playerTwoName: "Player 2",
      mapId: createdMap.id,
      unitPlacements: [
        { side: "player1", classId: "knight", x: 0, y: 0 },
        { side: "player2", classId: "archer", x: 3, y: 3 },
      ],
    });

    expect(setPiece.name).toBe("Knight Duel");
    expect(setPiece.playerOneName).toBe("Player 1");
    expect(setPiece.playerTwoName).toBe("Player 2");
    expect(setPiece.mapId).toBe(createdMap.id);
    expect(setPiece.unitPlacements).toEqual([
      { side: "player1", classId: "knight", x: 0, y: 0 },
      { side: "player2", classId: "archer", x: 3, y: 3 },
    ]);
    expect(setPiece.mapSnapshot.name).toBe("Preset Arena");
    expect(setPiece.mapSnapshot.tiles.find(tile => tile.x === 1 && tile.y === 1)?.elevation).toBe(6);

    const listed = listSetPieces();
    expect(listed.some(item => item.id === setPiece.id && item.mapName === "Preset Arena" && item.unitCount === 2)).toBe(
      true
    );
  });

  test("rejects set piece placements outside map bounds", () => {
    const createdMap = createMap({
      name: "Bounded Arena",
      width: 4,
      height: 4,
      defaultTileType: "grass",
      defaultElevation: 0,
    });

    expect(() =>
      createSetPiece({
        name: "Out of Bounds",
        playerOneName: "Player 1",
        playerTwoName: "Player 2",
        mapId: createdMap.id,
        unitPlacements: [{ side: "player1", classId: "knight", x: 10, y: 0 }],
      })
    ).toThrow("outside map bounds");
  });
});

describe("battle engine", () => {
  const createBattleFixture = () => {
    const map = createMap({
      name: "Duel Board",
      width: 3,
      height: 3,
      defaultTileType: "grass",
      defaultElevation: 0,
    });
    upsertMapTiles(map.id, [{ x: 1, y: 0, tileType: "water", elevation: 0 }]);
    const setPiece = createSetPiece({
      name: "Duel",
      playerOneName: "P1",
      playerTwoName: "P2",
      mapId: map.id,
      unitPlacements: [
        { side: "player1", classId: "knight", x: 0, y: 0 },
        { side: "player2", classId: "mage", x: 0, y: 2 },
      ],
    });

    const match = createBattleMatch({ setPieceId: setPiece.id });
    return { match, map };
  };

  const createBattleFixtureWithConfig = (options?: {
    width?: number;
    height?: number;
    mapTiles?: Array<{ x: number; y: number; tileType: "water" | "grass" | "forest" | "mountain" | "road"; elevation?: number }>;
    placements?: Array<{ side: "player1" | "player2"; classId: string; x: number; y: number }>;
  }) => {
    const map = createMap({
      name: "Duel Board",
      width: options?.width ?? 3,
      height: options?.height ?? 3,
      defaultTileType: "grass",
      defaultElevation: 0,
    });

    if (options?.mapTiles?.length) {
      upsertMapTiles(map.id, options.mapTiles);
    }

    const setPiece = createSetPiece({
      name: "Duel",
      playerOneName: "P1",
      playerTwoName: "P2",
      mapId: map.id,
      unitPlacements:
        options?.placements && options.placements.length > 0
          ? options.placements
          : [
              { side: "player1", classId: "knight", x: 0, y: 0 },
              { side: "player2", classId: "mage", x: 0, y: 2 },
            ],
    });

    const match = createBattleMatch({ setPieceId: setPiece.id });
    return { match, map };
  };

  test("supports move + ability/useAction + wait sequence across active turns", () => {
    const { match } = createBattleFixture();
    const activeFirst = match.units.find(unit => unit.id === match.turn.activeUnitId);
    expect(activeFirst?.id).toBe(1);

    const moveResult = submitBattleCommand(match.id, "player1", {
      clientActionId: "move-one",
      expectedRevision: 0,
      command: {
        type: "move",
        unitId: 1,
        path: [{ x: 0, y: 1 }],
      },
    });
    expect(moveResult.accepted).toBe(true);
    expect(moveResult.revision).toBe(1);
    expect(match.turn.activeUnitId).toBe(1);
    expect(getBattleMatch(match.id)?.turn.movePointsRemaining).toBe(4);

    const attackResult = submitBattleCommand(match.id, "player1", {
      clientActionId: "attack-one",
      expectedRevision: 1,
      command: {
        type: "useAction",
        unitId: 1,
        action: {
          actionKind: "weapon",
          weaponId: "knight:weapon",
          targetUnitId: 2,
        },
      },
    });
    expect(attackResult.accepted).toBe(true);
    expect(attackResult.revision).toBe(2);

    const waitResult = submitBattleCommand(match.id, "player1", {
      clientActionId: "wait-one",
      expectedRevision: 2,
      command: {
        type: "wait",
        unitId: 1,
      },
    });
    expect(waitResult.accepted).toBe(true);
    expect(waitResult.revision).toBe(3);
    expect(waitResult.match.turn.activeUnitId).toBe(2);
  });

  test("applies command idempotency with clientActionId", () => {
    const { match } = createBattleFixture();
    const first = submitBattleCommand(match.id, "player1", {
      clientActionId: "move-dup",
      expectedRevision: 0,
      command: {
        type: "move",
        unitId: 1,
        path: [{ x: 0, y: 1 }],
      },
    });

    const second = submitBattleCommand(match.id, "player1", {
      clientActionId: "move-dup",
      expectedRevision: 0,
      command: {
        type: "move",
        unitId: 1,
        path: [{ x: 0, y: 1 }],
      },
    });

    expect(first.accepted).toBe(true);
    expect(second.duplicate).toBe(true);
    expect(second.revision).toBe(first.revision);
    expect(second.accepted).toBe(true);
  });

  test("rejects stale expectedRevision and wrong-side commands", () => {
    const { match } = createBattleFixture();
    const stale = submitBattleCommand(match.id, "player1", {
      clientActionId: "stale",
      expectedRevision: 2,
      command: {
        type: "wait",
        unitId: 1,
      },
    });
    expect(stale.accepted).toBe(false);
    expect(stale.reason).toBe("Revision mismatch");

    const advance = submitBattleCommand(match.id, "player1", {
      clientActionId: "attack-turn-pass",
      expectedRevision: 0,
      command: {
        type: "wait",
        unitId: 1,
      },
    });
    expect(advance.accepted).toBe(true);

    const wrongSide = submitBattleCommand(match.id, "player1", {
      clientActionId: "wrong-side",
      expectedRevision: advance.revision,
      command: {
        type: "move",
        unitId: 1,
        path: [{ x: 0, y: 2 }],
      },
    });
    expect(wrongSide.accepted).toBe(false);
    expect(wrongSide.reason).toBe("Not your turn");
  });

  test("validates movement path and blocks impassable terrain", () => {
    const { match } = createBattleFixture();
    const invalidStep = submitBattleCommand(match.id, "player1", {
      clientActionId: "invalid-move",
      expectedRevision: 0,
      command: {
        type: "move",
        unitId: 1,
        path: [{ x: 1, y: 0 }],
      },
    });

    expect(invalidStep.accepted).toBe(false);
    expect(invalidStep.reason).toBe("Destination tile is blocked");
  });

  test("streams battle events and supports catch-up", () => {
    const { match } = createBattleFixture();
    submitBattleCommand(match.id, "player1", {
      clientActionId: "move-to-stream",
      expectedRevision: 0,
      command: {
        type: "move",
        unitId: 1,
        path: [{ x: 0, y: 1 }],
      },
    });

    const allEvents = listBattleEvents(match.id);
    expect(allEvents.length).toBeGreaterThan(0);
    expect(allEvents[allEvents.length - 1]?.payload).toHaveProperty("unitId");

    const withCatchup = listBattleEvents(match.id, allEvents[0]?.id ?? 0);
    expect(withCatchup.length).toBeLessThanOrEqual(allEvents.length - 1);
  });

  test("supports ability actions with target validation and tile targeting", () => {
    const { match } = createBattleFixtureWithConfig({
      width: 4,
      height: 4,
      placements: [
        { side: "player1", classId: "mage", x: 1, y: 1 },
        { side: "player2", classId: "knight", x: 2, y: 2 },
      ],
    });

    const area = submitBattleCommand(match.id, "player1", {
      clientActionId: "tile-burst",
      expectedRevision: 0,
      command: {
        type: "useAction",
        unitId: 1,
        action: {
          actionKind: "ability",
          abilityId: "mage-ember-burst",
          targetType: "tile",
          targetTile: {
            x: 2,
            y: 2,
          },
        },
      },
    });
    expect(area.accepted).toBe(true);
    expect(area.match.units.find(unit => unit.id === 2)?.hp).toBe(95);

    const passTurnForReplay = submitBattleCommand(match.id, "player1", {
      clientActionId: "reveal-turn-end",
      expectedRevision: 1,
      command: {
        type: "wait",
        unitId: 1,
      },
    });
    expect(passTurnForReplay.accepted).toBe(true);

    const skipPlayer2 = submitBattleCommand(match.id, "player2", {
      clientActionId: "skip-turn",
      expectedRevision: 2,
      command: {
        type: "wait",
        unitId: 2,
      },
    });
    expect(skipPlayer2.accepted).toBe(true);

    const invalidTargetType = submitBattleCommand(match.id, "player1", {
      clientActionId: "invalid-area",
      expectedRevision: 3,
      command: {
        type: "useAction",
        unitId: 1,
        action: {
          actionKind: "ability",
          abilityId: "mage-ember-burst",
          targetType: "enemy",
          targetUnitId: 2,
        },
      },
    });
    expect(invalidTargetType.accepted).toBe(false);
    expect(invalidTargetType.reason).toBe("Invalid target type for ability");
  });

  test("supports item actions and prevents use after charges are depleted", () => {
    const { match } = createBattleFixture();
    const firstTurn = submitBattleCommand(match.id, "player1", {
      clientActionId: "p1-pass-turn",
      expectedRevision: 0,
      command: {
        type: "wait",
        unitId: 1,
      },
    });
    expect(firstTurn.accepted).toBe(true);

    const usePotion = submitBattleCommand(match.id, "player2", {
      clientActionId: "use-potion",
      expectedRevision: 1,
      command: {
        type: "useAction",
        unitId: 2,
        action: {
          actionKind: "item",
          itemId: "healing_potion",
          targetType: "self",
        },
      },
    });
    expect(usePotion.accepted).toBe(true);
    expect(usePotion.match.units.find(unit => unit.id === 2)?.inventory.at(0)?.count).toBe(0);

    const endPlayer2Turn = submitBattleCommand(match.id, "player2", {
      clientActionId: "p2-end-turn",
      expectedRevision: 2,
      command: {
        type: "wait",
        unitId: 2,
      },
    });
    expect(endPlayer2Turn.accepted).toBe(true);

    const endPlayer1Turn = submitBattleCommand(match.id, "player1", {
      clientActionId: "p1-cycle",
      expectedRevision: 3,
      command: {
        type: "wait",
        unitId: 1,
      },
    });
    expect(endPlayer1Turn.accepted).toBe(true);

    const depletedPotion = submitBattleCommand(match.id, "player2", {
      clientActionId: "potion-empty",
      expectedRevision: 4,
      command: {
        type: "useAction",
        unitId: 2,
        action: {
          actionKind: "item",
          itemId: "healing_potion",
          targetType: "self",
        },
      },
    });
    expect(depletedPotion.accepted).toBe(false);
    expect(depletedPotion.reason).toBe("Item unavailable");
  });

  test("persists winner metadata on completion and rejects post-completion commands", () => {
    const { match } = createBattleFixtureWithConfig({
      width: 3,
      height: 3,
      placements: [{ side: "player1", classId: "knight", x: 0, y: 0 }],
    });

    const completion = submitBattleCommand(match.id, "player1", {
      clientActionId: "single-side-complete",
      expectedRevision: 0,
      command: {
        type: "wait",
        unitId: 1,
      },
    });
    expect(completion.accepted).toBe(true);
    expect(completion.match.status).toBe("completed");
    expect(completion.match.result?.winner).toBe("player1");
    expect(completion.match.result?.reason).toBe("elimination");
    expect(typeof completion.match.result?.completedAt).toBe("string");

    const postComplete = submitBattleCommand(match.id, "player1", {
      clientActionId: "post-complete-command",
      expectedRevision: completion.revision,
      command: {
        type: "wait",
        unitId: 1,
      },
    });
    expect(postComplete.accepted).toBe(false);
    expect(postComplete.reason).toBe("Match is not active");
  });
});
