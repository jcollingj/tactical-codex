import type { BattleGridPosition, BattleUnit, TacticalBattle, TileType } from "@/shared/game-types";

const TERRAIN_COST: Record<TileType, number> = {
  grass: 1,
  road: 1,
  forest: 2,
  mountain: 3,
  water: Number.POSITIVE_INFINITY,
};

const toKey = (x: number, y: number) => `${x}:${y}`;

const fromKey = (key: string): BattleGridPosition => {
  const [xPart, yPart] = key.split(":");
  return {
    x: Number.parseInt(xPart ?? "0", 10),
    y: Number.parseInt(yPart ?? "0", 10),
  };
};

const manhattanDistance = (from: BattleGridPosition, to: BattleGridPosition): number => {
  return Math.abs(from.x - to.x) + Math.abs(from.y - to.y);
};

const inBounds = (state: TacticalBattle, x: number, y: number): boolean => {
  return x >= 0 && y >= 0 && x < state.mapSnapshot.width && y < state.mapSnapshot.height;
};

const getTileCost = (state: TacticalBattle, x: number, y: number): number => {
  const tile = state.mapSnapshot.tiles.find(entry => entry.x === x && entry.y === y);
  if (!tile) {
    return Number.POSITIVE_INFINITY;
  }

  return TERRAIN_COST[tile.tileType];
};

const getTileElevation = (state: TacticalBattle, x: number, y: number): number => {
  const tile = state.mapSnapshot.tiles.find(entry => entry.x === x && entry.y === y);
  return tile?.elevation ?? 0;
};

interface MovementSearchResult {
  costByKey: Map<string, number>;
  previousByKey: Map<string, string>;
}

export const computeMovementSearch = (state: TacticalBattle, unit: BattleUnit): MovementSearchResult => {
  const startKey = toKey(unit.x, unit.y);
  const costByKey = new Map<string, number>([[startKey, 0]]);
  const previousByKey = new Map<string, string>();
  const queue: Array<{ x: number; y: number; cost: number }> = [{ x: unit.x, y: unit.y, cost: 0 }];
  const occupied = new Set(
    state.units.filter(entry => entry.alive && entry.id !== unit.id).map(entry => toKey(entry.x, entry.y))
  );

  while (queue.length > 0) {
    queue.sort((left, right) => left.cost - right.cost);
    const current = queue.shift();
    if (!current) {
      break;
    }

    const currentKey = toKey(current.x, current.y);
    const currentCost = costByKey.get(currentKey);
    if (currentCost === undefined || current.cost > currentCost) {
      continue;
    }

    const neighbors = [
      { x: current.x + 1, y: current.y },
      { x: current.x - 1, y: current.y },
      { x: current.x, y: current.y + 1 },
      { x: current.x, y: current.y - 1 },
    ];

    for (const neighbor of neighbors) {
      if (!inBounds(state, neighbor.x, neighbor.y)) {
        continue;
      }
      if (occupied.has(toKey(neighbor.x, neighbor.y))) {
        continue;
      }

      const terrainCost = getTileCost(state, neighbor.x, neighbor.y);
      if (!Number.isFinite(terrainCost)) {
        continue;
      }

      const elevationDelta = Math.max(
        0,
        Math.abs(getTileElevation(state, neighbor.x, neighbor.y) - getTileElevation(state, current.x, current.y))
      );
      const nextCost = current.cost + terrainCost + elevationDelta;
      if (nextCost > unit.movePointsRemaining) {
        continue;
      }

      const neighborKey = toKey(neighbor.x, neighbor.y);
      const previousCost = costByKey.get(neighborKey);
      if (previousCost !== undefined && previousCost <= nextCost) {
        continue;
      }

      costByKey.set(neighborKey, nextCost);
      previousByKey.set(neighborKey, currentKey);
      queue.push({ x: neighbor.x, y: neighbor.y, cost: nextCost });
    }
  }

  return { costByKey, previousByKey };
};

export const reconstructMovementPath = (
  start: BattleGridPosition,
  target: BattleGridPosition,
  previousByKey: Map<string, string>
): BattleGridPosition[] | null => {
  const startKey = toKey(start.x, start.y);
  const targetKey = toKey(target.x, target.y);
  if (targetKey === startKey) {
    return [];
  }

  if (!previousByKey.has(targetKey)) {
    return null;
  }

  const reversed: BattleGridPosition[] = [];
  let currentKey = targetKey;
  while (currentKey !== startKey) {
    reversed.push(fromKey(currentKey));
    const prev = previousByKey.get(currentKey);
    if (!prev) {
      return null;
    }
    currentKey = prev;
  }

  return reversed.reverse();
};

export const listWeaponTargetsInRange = (state: TacticalBattle, unit: BattleUnit): BattleUnit[] => {
  return state.units.filter(candidate => candidate.alive && candidate.side !== unit.side && manhattanDistance(unit, candidate) <= 1);
};

export const positionKey = (x: number, y: number): string => toKey(x, y);
