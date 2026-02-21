import { describe, expect, test } from "bun:test";
import type { TacticalBattle, TileType } from "@/shared/game-types";
import { computeMovementSearch, listWeaponTargetsInRange, reconstructMovementPath } from "./battle-navigation";

const makeBattle = (): TacticalBattle => {
  const tiles: TacticalBattle["mapSnapshot"]["tiles"] = [];
  for (let y = 0; y < 4; y += 1) {
    for (let x = 0; x < 4; x += 1) {
      tiles.push({
        x,
        y,
        tileType: (x === 2 && y === 1 ? "water" : "grass") as TileType,
        elevation: 0,
      });
    }
  }

  return {
    id: 1,
    setPieceId: 1,
    status: "in_progress",
    revision: 0,
    mapSnapshot: {
      id: 1,
      name: "test",
      width: 4,
      height: 4,
      updatedAt: "now",
      tiles,
    },
    turn: {
      activeUnitId: 1,
      initiative: [1, 2],
      activeIndex: 0,
      round: 1,
      movePointsRemaining: 3,
      actionAvailable: true,
    },
    units: [
      {
        id: 1,
        side: "player1",
        classId: "knight",
        x: 1,
        y: 1,
        hp: 100,
        maxHp: 100,
        ap: 5,
        maxAp: 5,
        alive: true,
        weaponId: "knight:weapon",
        movePointsRemaining: 3,
        movePointsMax: 5,
        inventory: [],
      },
      {
        id: 2,
        side: "player2",
        classId: "mage",
        x: 2,
        y: 2,
        hp: 60,
        maxHp: 60,
        ap: 7,
        maxAp: 7,
        alive: true,
        weaponId: "mage:weapon",
        movePointsRemaining: 7,
        movePointsMax: 7,
        inventory: [],
      },
    ],
  };
};

describe("battle navigation", () => {
  test("computes reachable movement tiles and avoids blocked terrain", () => {
    const battle = makeBattle();
    const actor = battle.units[0]!;
    const search = computeMovementSearch(battle, actor);

    expect(search.costByKey.has("2:1")).toBe(false); // water
    expect(search.costByKey.has("2:2")).toBe(false); // occupied by enemy
    expect(search.costByKey.has("0:1")).toBe(true);
  });

  test("reconstructs movement path from predecessor map", () => {
    const battle = makeBattle();
    const actor = battle.units[0]!;
    const search = computeMovementSearch(battle, actor);
    const path = reconstructMovementPath({ x: actor.x, y: actor.y }, { x: 0, y: 1 }, search.previousByKey);

    expect(path).toEqual([{ x: 0, y: 1 }]);
  });

  test("finds adjacent weapon targets", () => {
    const battle = makeBattle();
    const actor = battle.units[0]!;
    const targets = listWeaponTargetsInRange(battle, actor);

    expect(targets).toHaveLength(0);
    battle.units[1]!.x = 1;
    battle.units[1]!.y = 2;
    const adjacentTargets = listWeaponTargetsInRange(battle, actor);
    expect(adjacentTargets.map(unit => unit.id)).toEqual([2]);
  });
});
