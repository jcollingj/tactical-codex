import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import {
  type ClassDefinition,
  type MatchSetPiece,
  type TacticalBattle,
  type BattleCommandEnvelope,
  type BattleCommandResult,
  type BattleGridPosition,
  type BattleCommand,
  type BattleCommandKind,
  type BattleMoveCommand,
  type BattleWaitCommand,
  type BattleActionPayload,
  type BattleMatchSummary,
  type PlayerSide,
  type SetPieceUnitPlacement,
  type SetPieceSummary,
  TILE_TYPES,
  type TacticalMap,
  type TileType,
  type BattleUseActionCommand,
  type BattleTurnEvent,
} from "../shared/game-types";

const configuredDbPath = process.env.TACTICAL_DB_PATH?.trim() || resolve(process.cwd(), "data", "tactical-rpg.sqlite");
const isMemoryDatabase = configuredDbPath === ":memory:";
if (!isMemoryDatabase) {
  mkdirSync(dirname(configuredDbPath), { recursive: true });
}

const db = new Database(configuredDbPath, { create: true });
db.exec("PRAGMA foreign_keys = ON;");

const VALID_TILE_TYPES = new Set<string>(TILE_TYPES);
const VALID_PLAYER_SIDES = new Set<PlayerSide>(["player1", "player2"]);

const schemaSql = `
CREATE TABLE IF NOT EXISTS maps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS map_tiles (
  map_id INTEGER NOT NULL,
  x INTEGER NOT NULL,
  y INTEGER NOT NULL,
  tile_type TEXT NOT NULL,
  elevation INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (map_id, x, y),
  FOREIGN KEY (map_id) REFERENCES maps (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS match_set_pieces (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  player_one_name TEXT NOT NULL,
  player_two_name TEXT NOT NULL,
  map_id INTEGER NOT NULL,
  unit_placements_json TEXT NOT NULL DEFAULT '[]',
  map_snapshot_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (map_id) REFERENCES maps (id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS classes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  base_hp INTEGER NOT NULL,
  base_ap INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS abilities (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  range_min INTEGER NOT NULL,
  range_max INTEGER NOT NULL,
  ap_cost INTEGER NOT NULL,
  target_type TEXT NOT NULL,
  FOREIGN KEY (class_id) REFERENCES classes (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS battle_matches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  set_piece_id INTEGER NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'in_progress',
  state_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (set_piece_id) REFERENCES match_set_pieces (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS battle_commands (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id INTEGER NOT NULL,
  client_action_id TEXT NOT NULL,
  response_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (match_id) REFERENCES battle_matches (id) ON DELETE CASCADE,
  UNIQUE (match_id, client_action_id)
);

CREATE TABLE IF NOT EXISTS battle_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id INTEGER NOT NULL,
  revision INTEGER NOT NULL,
  topic TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (match_id) REFERENCES battle_matches (id) ON DELETE CASCADE
);
`;

db.exec(schemaSql);

const ensureSetPieceUnitPlacementsColumn = () => {
  const columns = db
    .prepare("PRAGMA table_info(match_set_pieces)")
    .all() as Array<{ name: string }>;

  if (columns.some(column => column.name === "unit_placements_json")) {
    return;
  }

  db.exec("ALTER TABLE match_set_pieces ADD COLUMN unit_placements_json TEXT NOT NULL DEFAULT '[]'");
};

ensureSetPieceUnitPlacementsColumn();

interface MapRow {
  id: number;
  name: string;
  width: number;
  height: number;
  updated_at: string;
}

interface TileRow {
  x: number;
  y: number;
  tile_type: string;
  elevation: number;
}

interface ClassRow {
  class_id: string;
  class_name: string;
  class_description: string;
  base_hp: number;
  base_ap: number;
  ability_id: string;
  ability_name: string;
  ability_description: string;
  range_min: number;
  range_max: number;
  ap_cost: number;
  target_type: "enemy" | "ally" | "self" | "tile";
}

interface SetPieceSummaryRow {
  id: number;
  name: string;
  player_one_name: string;
  player_two_name: string;
  map_id: number;
  map_name: string;
  unit_placements_json: string;
  created_at: string;
}

interface SetPieceDetailRow extends SetPieceSummaryRow {
  map_snapshot_json: string;
}

interface BattleMatchRow {
  id: number;
  set_piece_id: number;
  revision: number;
  status: "in_progress" | "completed";
  state_json: string;
  created_at: string;
  updated_at: string;
}

interface BattleCommandRow {
  id: number;
  response_json: string;
}

interface BattleEventRow {
  id: number;
  revision: number;
  topic: string;
  payload_json: string;
  created_at: string;
}

interface BattleCostedEvent {
  id: number;
  topic: string;
  revision: number;
  payload: Record<string, unknown>;
}

interface CreateMapInput {
  name: string;
  width: number;
  height: number;
  defaultTileType: TileType;
  defaultElevation: number;
}

interface CreateSetPieceInput {
  name: string;
  playerOneName: string;
  playerTwoName: string;
  mapId: number;
  unitPlacements?: SetPieceUnitPlacement[];
}

interface TileWrite {
  x: number;
  y: number;
  tileType: TileType;
  elevation?: number;
}

interface BattleCreateInput {
  setPieceId: number;
}

const mapSummaryStmt = db.prepare("SELECT id, name, width, height, updated_at FROM maps ORDER BY updated_at DESC, id DESC");
const mapByIdStmt = db.prepare("SELECT id, name, width, height, updated_at FROM maps WHERE id = ?");
const mapTilesByMapStmt = db.prepare(
  "SELECT x, y, tile_type, elevation FROM map_tiles WHERE map_id = ? ORDER BY y ASC, x ASC"
);
const createMapStmt = db.prepare("INSERT INTO maps (name, width, height) VALUES (?, ?, ?)");
const insertTileStmt = db.prepare(
  "INSERT INTO map_tiles (map_id, x, y, tile_type, elevation) VALUES (?, ?, ?, ?, ?)"
);
const upsertTileStmt = db.prepare(`
  INSERT INTO map_tiles (map_id, x, y, tile_type, elevation)
  VALUES (?, ?, ?, ?, ?)
  ON CONFLICT(map_id, x, y)
  DO UPDATE SET tile_type = excluded.tile_type, elevation = excluded.elevation
`);
const updateMapTouchedStmt = db.prepare("UPDATE maps SET updated_at = CURRENT_TIMESTAMP WHERE id = ?");
const createSetPieceStmt = db.prepare(`
  INSERT INTO match_set_pieces (name, player_one_name, player_two_name, map_id, unit_placements_json, map_snapshot_json)
  VALUES (?, ?, ?, ?, ?, ?)
`);
const updateSetPieceStmt = db.prepare(`
  UPDATE match_set_pieces
  SET
    name = ?,
    player_one_name = ?,
    player_two_name = ?,
    map_id = ?,
    unit_placements_json = ?,
    map_snapshot_json = ?,
    updated_at = CURRENT_TIMESTAMP
  WHERE id = ?
`);
const setPieceListStmt = db.prepare(`
  SELECT
    sp.id,
    sp.name,
    sp.player_one_name,
    sp.player_two_name,
    sp.map_id,
    m.name AS map_name,
    sp.unit_placements_json,
    sp.created_at
  FROM match_set_pieces sp
  JOIN maps m ON m.id = sp.map_id
  ORDER BY sp.created_at DESC, sp.id DESC
`);
const setPieceByIdStmt = db.prepare(`
  SELECT
    sp.id,
    sp.name,
    sp.player_one_name,
    sp.player_two_name,
    sp.map_id,
    m.name AS map_name,
    sp.unit_placements_json,
    sp.map_snapshot_json,
    sp.created_at
  FROM match_set_pieces sp
  JOIN maps m ON m.id = sp.map_id
  WHERE sp.id = ?
`);

const insertClassStmt = db.prepare(`
  INSERT INTO classes (id, name, description, base_hp, base_ap)
  VALUES (?, ?, ?, ?, ?)
  ON CONFLICT(id)
  DO UPDATE SET
    name = excluded.name,
    description = excluded.description,
    base_hp = excluded.base_hp,
    base_ap = excluded.base_ap
`);

const insertAbilityStmt = db.prepare(`
  INSERT INTO abilities (id, class_id, name, description, range_min, range_max, ap_cost, target_type)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id)
  DO UPDATE SET
    class_id = excluded.class_id,
    name = excluded.name,
    description = excluded.description,
    range_min = excluded.range_min,
    range_max = excluded.range_max,
    ap_cost = excluded.ap_cost,
    target_type = excluded.target_type
`);

const classListStmt = db.prepare(`
  SELECT
    c.id AS class_id,
    c.name AS class_name,
    c.description AS class_description,
    c.base_hp,
    c.base_ap,
    a.id AS ability_id,
    a.name AS ability_name,
    a.description AS ability_description,
    a.range_min,
    a.range_max,
    a.ap_cost,
    a.target_type
  FROM classes c
  LEFT JOIN abilities a ON a.class_id = c.id
  ORDER BY c.id ASC, a.ap_cost ASC, a.name ASC
`);
const classByIdStmt = db.prepare("SELECT id FROM classes WHERE id = ?");
const classDetailStmt = db.prepare(
  "SELECT id, name, description, base_hp, base_ap FROM classes WHERE id = ?"
);
const abilityByIdStmt = db.prepare(
  "SELECT id, class_id, name, description, range_min, range_max, ap_cost, target_type FROM abilities WHERE id = ?"
);
const createBattleMatchStmt = db.prepare(`
  INSERT INTO battle_matches (set_piece_id, revision, status, state_json)
  VALUES (?, 0, 'in_progress', ?)
`);
const getBattleMatchStmt = db.prepare(`
  SELECT id, set_piece_id, revision, status, state_json, created_at, updated_at
  FROM battle_matches
  WHERE id = ?
`);
const updateBattleMatchStmt = db.prepare(`
  UPDATE battle_matches
  SET revision = ?, state_json = ?, status = ?, updated_at = CURRENT_TIMESTAMP
  WHERE id = ?
`);
const insertBattleCommandStmt = db.prepare(`
  INSERT INTO battle_commands (match_id, client_action_id, response_json)
  VALUES (?, ?, ?)
`);
const getBattleCommandStmt = db.prepare(`
  SELECT id, response_json
  FROM battle_commands
  WHERE match_id = ? AND client_action_id = ?
`);
const insertBattleEventStmt = db.prepare(`
  INSERT INTO battle_events (match_id, revision, topic, payload_json)
  VALUES (?, ?, ?, ?)
`);
const listBattleEventsStmt = db.prepare(`
  SELECT id, revision, topic, payload_json, created_at
  FROM battle_events
  WHERE match_id = ? AND id > ?
  ORDER BY id ASC
`);

const mapRowToSummary = (row: MapRow) => ({
  id: Number(row.id),
  name: String(row.name),
  width: Number(row.width),
  height: Number(row.height),
  updatedAt: String(row.updated_at),
});

const tileRowToRecord = (row: TileRow) => ({
  x: Number(row.x),
  y: Number(row.y),
  tileType: row.tile_type as TileType,
  elevation: Number(row.elevation),
});

const parseUnitPlacements = (serialized: string): SetPieceUnitPlacement[] => {
  let value: unknown;
  try {
    value = JSON.parse(serialized);
  } catch {
    throw new Error("Corrupted unit placement data in set piece");
  }

  if (!Array.isArray(value)) {
    throw new Error("Corrupted unit placement data in set piece");
  }

  return value.map(entry => {
    const item = entry as Partial<SetPieceUnitPlacement>;
    if (
      !item ||
      typeof item !== "object" ||
      !VALID_PLAYER_SIDES.has(item.side as PlayerSide) ||
      typeof item.classId !== "string" ||
      !Number.isInteger(item.x) ||
      !Number.isInteger(item.y)
    ) {
      throw new Error("Corrupted unit placement data in set piece");
    }

    return {
      side: item.side as PlayerSide,
      classId: item.classId,
      x: item.x as number,
      y: item.y as number,
    };
  });
};

const setPieceSummaryRowToRecord = (row: SetPieceSummaryRow): SetPieceSummary => {
  const unitPlacements = parseUnitPlacements(row.unit_placements_json);
  return {
    id: Number(row.id),
    name: row.name,
    playerOneName: row.player_one_name,
    playerTwoName: row.player_two_name,
    mapId: Number(row.map_id),
    mapName: row.map_name,
    unitCount: unitPlacements.length,
    createdAt: row.created_at,
  };
};

const parseMapSnapshot = (serialized: string): TacticalMap => {
  try {
    return JSON.parse(serialized) as TacticalMap;
  } catch {
    throw new Error("Corrupted map snapshot in set piece");
  }
};

const getClassDetails = (classId: string) => {
  const row = classDetailStmt.get(classId) as
    | {
        id: string;
        name: string;
        description: string;
        base_hp: number;
        base_ap: number;
      }
    | null;
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    description: row.description,
    baseHp: Number(row.base_hp),
    baseAp: Number(row.base_ap),
  };
};

const parseBattleState = (serialized: string): TacticalBattle => {
  try {
    return JSON.parse(serialized) as TacticalBattle;
  } catch {
    throw new Error("Corrupted battle state");
  }
};

const serializeBattleState = (state: TacticalBattle): string => JSON.stringify(state);

const parseBattleEvents = (rows: BattleEventRow[]): BattleCostedEvent[] =>
  rows.map(row => ({
    id: Number(row.id),
    topic: row.topic,
    revision: Number(row.revision),
    payload: JSON.parse(row.payload_json) as Record<string, unknown>,
  }));

const emitBattleEvent = (matchId: number, revision: number, topic: string, payload: Record<string, unknown>) => {
  insertBattleEventStmt.run(matchId, revision, topic, JSON.stringify(payload));
};

const buildBattleSnapshotFromSetPiece = (setPiece: MatchSetPiece): TacticalBattle => {
  const mapSnapshot = setPiece.mapSnapshot;
  const placements = setPiece.unitPlacements;
  const fallback = [
    { side: "player1" as PlayerSide, classId: "archer", x: 0, y: 0 },
    { side: "player2" as PlayerSide, classId: "knight", x: Math.max(0, mapSnapshot.width - 1), y: Math.max(0, mapSnapshot.height - 1) },
  ];

  const normalizedPlacements = placements.length > 0 ? placements : fallback;
  const units = normalizedPlacements.map((placement, index) => {
    const classDetails = getClassDetails(placement.classId);
    if (!classDetails) {
      throw new Error(`Unknown class id in set piece: ${placement.classId}`);
    }

    return {
      id: index + 1,
      side: placement.side,
      classId: placement.classId,
      x: placement.x,
      y: placement.y,
      hp: classDetails.baseHp,
      maxHp: classDetails.baseHp,
      ap: classDetails.baseAp,
      maxAp: classDetails.baseAp,
      alive: true,
      weaponId: `${placement.classId}:weapon`,
      movePointsRemaining: classDetails.baseAp,
      movePointsMax: classDetails.baseAp,
      inventory: [{ itemId: "healing_potion", count: 1 }],
    };
  });

  const initiative = units.map(unit => unit.id);
  return {
    id: 0,
    setPieceId: setPiece.id,
    status: "in_progress",
    revision: 0,
    mapSnapshot,
    turn: {
      activeUnitId: units[0]?.id ?? 0,
      initiative,
      activeIndex: 0,
      round: 1,
      movePointsRemaining: units[0]?.movePointsMax ?? 0,
      actionAvailable: true,
    },
    units,
  };
};

const isInBounds = (state: TacticalBattle, x: number, y: number) => {
  return x >= 0 && x < state.mapSnapshot.width && y >= 0 && y < state.mapSnapshot.height;
};

const getUnitById = (state: TacticalBattle, unitId: number) => state.units.find(unit => unit.id === unitId) ?? null;

const distance = (from: BattleGridPosition, to: BattleGridPosition) => Math.abs(from.x - to.x) + Math.abs(from.y - to.y);

const TERRAIN_COST_BY_TILE: Record<TileType, number> = {
  grass: 1,
  road: 1,
  forest: 2,
  mountain: 3,
  water: 9999,
};

const getTileAt = (state: TacticalBattle, x: number, y: number) => {
  return state.mapSnapshot.tiles.find(entry => entry.x === x && entry.y === y) ?? null;
};

const clampMovementCost = (tile: ReturnType<typeof getTileAt> | null): number => {
  if (!tile) {
    return Number.POSITIVE_INFINITY;
  }

  const baseCost = TERRAIN_COST_BY_TILE[tile.tileType];
  return baseCost >= 9999 ? Number.POSITIVE_INFINITY : baseCost;
};

type BattleResolutionResult =
  | { accepted: true; events: BattleTurnEvent[]; reason?: never }
  | { accepted: false; reason: string; events?: never };

const createBattleError = (reason: string) => ({ accepted: false, reason } as const);

export const listMaps = () => {
  const rows = mapSummaryStmt.all() as MapRow[];
  return rows.map(mapRowToSummary);
};

export const getMapById = (id: number): TacticalMap | null => {
  const map = mapByIdStmt.get(id) as MapRow | null;
  if (!map) {
    return null;
  }

  const tiles = (mapTilesByMapStmt.all(id) as TileRow[]).map(tileRowToRecord);
  return {
    ...mapRowToSummary(map),
    tiles,
  };
};

export const listSetPieces = (): SetPieceSummary[] => {
  const rows = setPieceListStmt.all() as SetPieceSummaryRow[];
  return rows.map(setPieceSummaryRowToRecord);
};

export const getSetPieceById = (id: number): MatchSetPiece | null => {
  const row = setPieceByIdStmt.get(id) as SetPieceDetailRow | null;
  if (!row) {
    return null;
  }

  const unitPlacements = parseUnitPlacements(row.unit_placements_json);
  return {
    ...setPieceSummaryRowToRecord(row),
    unitPlacements,
    mapSnapshot: parseMapSnapshot(row.map_snapshot_json),
  };
};

const validateSetPieceUnitPlacements = (
  map: TacticalMap,
  inputPlacements: SetPieceUnitPlacement[] | undefined
): SetPieceUnitPlacement[] => {
  const placements = inputPlacements ?? [];

  return placements.map((item, index) => {
    if (!VALID_PLAYER_SIDES.has(item.side)) {
      throw new Error(`Unsupported side at placement ${index + 1}`);
    }

    if (typeof item.classId !== "string" || item.classId.trim().length === 0) {
      throw new Error(`Missing classId at placement ${index + 1}`);
    }

    if (!Number.isInteger(item.x) || !Number.isInteger(item.y)) {
      throw new Error(`Invalid coordinates at placement ${index + 1}`);
    }

    if (item.x < 0 || item.x >= map.width || item.y < 0 || item.y >= map.height) {
      throw new Error("One or more unit placements are outside map bounds");
    }

    const classExists = classByIdStmt.get(item.classId) as { id: string } | null;
    if (!classExists) {
      throw new Error(`Unknown class id in unit placements: ${item.classId}`);
    }

    return {
      side: item.side,
      classId: item.classId,
      x: item.x,
      y: item.y,
    };
  });
};

export const createSetPiece = (input: CreateSetPieceInput): MatchSetPiece => {
  const map = getMapById(input.mapId);
  if (!map) {
    throw new Error("Map not found");
  }
  const unitPlacements = validateSetPieceUnitPlacements(map, input.unitPlacements);

  const result = createSetPieceStmt.run(
    input.name,
    input.playerOneName,
    input.playerTwoName,
    input.mapId,
    JSON.stringify(unitPlacements),
    JSON.stringify(map)
  );
  const setPieceId = Number(result.lastInsertRowid);
  const created = getSetPieceById(setPieceId);
  if (!created) {
    throw new Error("Failed to load created set piece");
  }

  return created;
};

export const updateSetPiece = (setPieceId: number, input: CreateSetPieceInput): MatchSetPiece => {
  const existing = getSetPieceById(setPieceId);
  if (!existing) {
    throw new Error("Set piece not found");
  }

  const map = getMapById(input.mapId);
  if (!map) {
    throw new Error("Map not found");
  }
  const unitPlacements = validateSetPieceUnitPlacements(map, input.unitPlacements);

  const result = updateSetPieceStmt.run(
    input.name,
    input.playerOneName,
    input.playerTwoName,
    input.mapId,
    JSON.stringify(unitPlacements),
    JSON.stringify(map),
    setPieceId
  );
  if (Number(result.changes) === 0) {
    throw new Error("Set piece not found");
  }

  const updated = getSetPieceById(setPieceId);
  if (!updated) {
    throw new Error("Failed to load updated set piece");
  }

  return updated;
};

export const createMap = (input: CreateMapInput): TacticalMap => {
  if (!VALID_TILE_TYPES.has(input.defaultTileType)) {
    throw new Error(`Unsupported tile type: ${input.defaultTileType}`);
  }
  if (!Number.isInteger(input.defaultElevation) || input.defaultElevation < 0 || input.defaultElevation > 10) {
    throw new Error(`Unsupported default elevation: ${input.defaultElevation}`);
  }

  const result = createMapStmt.run(input.name, input.width, input.height);
  const mapId = Number(result.lastInsertRowid);

  for (let y = 0; y < input.height; y += 1) {
    for (let x = 0; x < input.width; x += 1) {
      insertTileStmt.run(mapId, x, y, input.defaultTileType, input.defaultElevation);
    }
  }

  const created = getMapById(mapId);
  if (!created) {
    throw new Error("Failed to load created map");
  }

  return created;
};

const upsertTilesTx = db.transaction((mapId: number, tiles: TileWrite[]) => {
  for (const tile of tiles) {
    if (!VALID_TILE_TYPES.has(tile.tileType)) {
      throw new Error(`Unsupported tile type: ${tile.tileType}`);
    }

    upsertTileStmt.run(mapId, tile.x, tile.y, tile.tileType, tile.elevation ?? 0);
  }

  updateMapTouchedStmt.run(mapId);
});

export const upsertMapTiles = (mapId: number, tiles: TileWrite[]) => {
  upsertTilesTx(mapId, tiles);
};

const resolveMovement = (
  state: TacticalBattle,
  commandUnitId: number,
  path: BattleGridPosition[]
): BattleResolutionResult => {
  const unit = getUnitById(state, commandUnitId);
  if (!unit) {
    return createBattleError("Unit not found");
  }
  if (!commandUnitId || !Number.isInteger(commandUnitId)) {
    return createBattleError("Invalid unit id");
  }
  if (commandUnitId !== unit.id) {
    return createBattleError("Wrong unit for current turn");
  }
  if (!unit.alive) {
    return createBattleError("Unit is defeated");
  }
  if (!path.length) {
    return createBattleError("Path cannot be empty");
  }

  const occupied = new Map(
    state.units
      .filter(entry => entry.alive && entry.id !== unit.id)
      .map(entry => [`${entry.x}:${entry.y}`, entry.id])
  );
  let stepCost = 0;
  let from: BattleGridPosition = { x: unit.x, y: unit.y };
  for (const tile of path) {
    const to = tile;
    if (!isInBounds(state, to.x, to.y)) {
      return createBattleError("Movement target out of bounds");
    }
    if (distance(from, to) !== 1) {
      return createBattleError("Movement path must be contiguous");
    }
    const tileOccupant = occupied.get(`${to.x}:${to.y}`);
    if (tileOccupant) {
      return createBattleError("Path is blocked by a unit");
    }

    const destinationTile = getTileAt(state, to.x, to.y);
    if (!destinationTile) {
      return createBattleError("Invalid destination tile");
    }

    const terrainCost = clampMovementCost(destinationTile);
    if (!Number.isFinite(terrainCost)) {
      return createBattleError("Destination tile is blocked");
    }

    const fromTile = getTileAt(state, from.x, from.y);
    if (!fromTile) {
      return createBattleError("Source tile missing");
    }
    const stepElevation = Math.abs(destinationTile.elevation - fromTile.elevation);
    stepCost += terrainCost + Math.max(0, stepElevation);
    from = to;
  }

  if (stepCost > state.turn.movePointsRemaining) {
    return createBattleError("Not enough movement points");
  }

  const finalTile = path[path.length - 1];
  if (!finalTile) {
    return createBattleError("Path cannot be empty");
  }
  unit.x = finalTile.x;
  unit.y = finalTile.y;
  unit.movePointsRemaining -= stepCost;
  state.turn.movePointsRemaining = unit.movePointsRemaining;

  return {
    accepted: true,
    events: [
      {
        topic: "battle.unit.moved",
        payload: { unitId: commandUnitId, path, cost: stepCost },
      },
    ],
  };
};

const resolveUseAction = (state: TacticalBattle, side: PlayerSide, command: BattleUseActionCommand): BattleResolutionResult => {
  const unit = getUnitById(state, command.unitId);
  if (!unit) {
    return createBattleError("Unit not found");
  }

  if (!state.turn.actionAvailable) {
    return createBattleError("No action remaining this turn");
  }

  if (!unit.alive) {
    return createBattleError("Unit is defeated");
  }

  if (command.unitId !== state.turn.activeUnitId) {
    return createBattleError("Wrong unit for current turn");
  }

  if (unit.side !== side) {
    return createBattleError("Unit does not belong to active side");
  }

  const events: BattleTurnEvent[] = [];
  const action = command.action;
  const actionPayloadTypeHint: BattleActionPayload = action;
  void actionPayloadTypeHint;
  let targetUnit: (typeof state.units)[number] | null = null;
  let damage = 0;
  const sourceState = { ...unit };
  const applyDamage = (target: typeof unit, amount: number) => {
    if (!target.alive) {
      return 0;
    }

    target.hp = Math.max(0, target.hp - amount);
    if (target.hp === 0) {
      target.alive = false;
      events.push({
        topic: "battle.unit.defeated",
        payload: { unitId: target.id, byUnitId: unit.id },
      });
    }
    return amount;
  };

  if (action.actionKind === "weapon") {
    if (unit.ap < 1) {
      return createBattleError("Insufficient action points");
    }

    targetUnit = state.units.find(unitData => unitData.id === action.targetUnitId) ?? null;
    if (!targetUnit) {
      return createBattleError("Weapon target not found");
    }
    if (!targetUnit.alive) {
      return createBattleError("Target is already defeated");
    }
    if (targetUnit.side === side) {
      return createBattleError("Invalid weapon target side");
    }
    if (distance(unit, targetUnit) > 1) {
      return createBattleError("Weapon target out of range");
    }

    damage = Math.max(1, Math.floor(sourceState.ap / 2) + 3);
    unit.ap -= 1;
  } else if (action.actionKind === "ability") {
    const abilityRow = abilityByIdStmt.get(action.abilityId) as
      | {
          id: string;
          range_max: number;
          range_min: number;
          ap_cost: number;
          target_type: "enemy" | "ally" | "self" | "tile";
        }
      | null;
    if (!abilityRow) {
      return createBattleError("Unknown ability id");
    }
    if (unit.ap < abilityRow.ap_cost) {
      return createBattleError("Insufficient action points");
    }

    if (action.targetType !== abilityRow.target_type) {
      return createBattleError("Invalid target type for ability");
    }

    if (abilityRow.target_type === "tile") {
      if (!action.targetTile) {
        return createBattleError("Tile target required");
      }
      if (!isInBounds(state, action.targetTile.x, action.targetTile.y)) {
        return createBattleError("Target tile is out of bounds");
      }

      const tileRange = distance(unit, action.targetTile);
      if (tileRange < abilityRow.range_min || tileRange > abilityRow.range_max) {
        return createBattleError("Target is outside ability range");
      }

      const tileTargets = state.units.filter(
        entry => entry.alive && entry.x === action.targetTile!.x && entry.y === action.targetTile!.y
      );
      if (!tileTargets.length) {
        return createBattleError("No valid tile target");
      }

      for (const target of tileTargets) {
        if (target.side === side) {
          continue;
        }
        damage = Math.max(1, abilityRow.ap_cost + 2);
        applyDamage(target, damage);
      }
      unit.ap -= abilityRow.ap_cost;
    } else if (abilityRow.target_type === "self") {
      targetUnit = unit;
      if (action.targetType !== "self" || action.targetUnitId !== unit.id) {
        return createBattleError("Invalid self target");
      }
      if (action.abilityId === "mage-mana-surge" || action.abilityId === "archer-hawk-eye") {
        const healAmount = 2;
        targetUnit.hp = Math.min(targetUnit.maxHp, targetUnit.hp + healAmount);
        events.push({ topic: "battle.unit.healed", payload: { unitId: unit.id, amount: healAmount } });
      }
      unit.ap -= abilityRow.ap_cost;
    } else {
      targetUnit = state.units.find(entry => entry.id === action.targetUnitId) ?? null;
      if (!targetUnit || !targetUnit.alive) {
        return createBattleError("Ability target not found");
      }

      const range = distance(unit, targetUnit);
      if (range < abilityRow.range_min || range > abilityRow.range_max) {
        return createBattleError("Target is outside ability range");
      }

      if (abilityRow.target_type === "enemy" && targetUnit.side === side) {
        return createBattleError("Invalid ability target side");
      }
      if (abilityRow.target_type === "ally" && targetUnit.side !== side) {
        return createBattleError("Invalid ability target side");
      }

      const abilityDamage = Math.max(1, abilityRow.ap_cost + 1);
      damage = abilityDamage;
      if (abilityRow.target_type === "ally" && targetUnit.id === unit.id) {
        damage = 0;
      }
      unit.ap -= abilityRow.ap_cost;
    }
  } else {
    const inventoryIndex = unit.inventory.findIndex(item => item.itemId === action.itemId);
    const inventory = inventoryIndex < 0 ? undefined : unit.inventory[inventoryIndex];
    if (!inventory || inventory.count < 1) {
      return createBattleError("Item unavailable");
    }
    targetUnit = action.targetType === "self" ? unit : state.units.find(entry => entry.id === action.targetUnitId) ?? null;
    if (!targetUnit) {
      return createBattleError("Item target not found");
    }
    if (!targetUnit.alive) {
      return createBattleError("Target already defeated");
    }
    if (action.targetType === "self" && targetUnit.id !== unit.id) {
      return createBattleError("Self target required");
    }
    if (action.itemId !== "healing_potion") {
      return createBattleError("Unknown item action");
    }
    if (targetUnit.side !== side) {
      return createBattleError("Invalid item target");
    }

    const healAmount = 4;
    targetUnit.hp = Math.min(targetUnit.maxHp, targetUnit.hp + healAmount);
    inventory.count -= 1;
    events.push({ topic: "battle.unit.healed", payload: { unitId: targetUnit.id, amount: healAmount } });
  }

  if (targetUnit && damage > 0) {
    applyDamage(targetUnit, damage);
  }

  state.turn.actionAvailable = false;
  events.push({
    topic: "battle.unit.action.used",
    payload: { unitId: unit.id, actionKind: action.actionKind, action },
  });

  return {
    accepted: true,
    events,
  };
};

const resolveWait = (state: TacticalBattle, unitId: number) => {
  const unit = getUnitById(state, unitId);
  if (!unit) {
    return createBattleError("Unit not found");
  }

  if (!unit.alive) {
    return createBattleError("Unit is defeated");
  }

  return {
    accepted: true,
    events: [
      {
        topic: "battle.turn.ended",
        payload: { unitId },
      },
    ],
  };
};

const advanceTurn = (state: TacticalBattle) => {
  const initiativeLength = state.turn.initiative.length;
  let nextIndex = initiativeLength === 0 ? 0 : (state.turn.activeIndex + 1) % initiativeLength;
  for (let tries = 0; tries < initiativeLength; tries += 1) {
    const candidateId = state.turn.initiative[nextIndex];
    const candidate = getUnitById(state, candidateId ?? -1);
    if (candidate?.alive) {
      break;
    }

    nextIndex = (nextIndex + 1) % initiativeLength;
    if (nextIndex === 0) {
      state.turn.round += 1;
    }
  }

  const activeUnitId = state.turn.initiative[nextIndex] ?? state.turn.activeUnitId;
  const activeUnit = getUnitById(state, activeUnitId);

  if (state.turn.activeIndex >= state.turn.initiative.length - 1) {
    state.turn.round += 1;
  }

  state.turn.activeIndex = nextIndex;
  state.turn.activeUnitId = activeUnitId;
  state.turn.movePointsRemaining = activeUnit?.movePointsMax ?? 0;
  state.turn.actionAvailable = true;
  if (activeUnit) {
    activeUnit.movePointsRemaining = activeUnit.movePointsMax;
    activeUnit.ap = activeUnit.maxAp;
  }
};

const detectWinnerSide = (state: TacticalBattle): PlayerSide | null => {
  const player1Alive = state.units.some(unit => unit.side === "player1" && unit.alive);
  const player2Alive = state.units.some(unit => unit.side === "player2" && unit.alive);
  if (player1Alive && !player2Alive) {
    return "player1";
  }

  if (player2Alive && !player1Alive) {
    return "player2";
  }

  return null;
};

export const submitBattleCommand = (
  matchId: number,
  actorSide: PlayerSide,
  envelope: Omit<BattleCommandEnvelope, "actorSide">
): BattleCommandResult => {
  const parsed = getBattleMatchStmt.get(matchId) as BattleMatchRow | null;
  if (!parsed) {
    throw new Error("Match not found");
  }

  const existing = getBattleCommandStmt.get(matchId, envelope.clientActionId) as BattleCommandRow | null;
  if (existing) {
    const decoded = JSON.parse(existing.response_json) as BattleCommandResult;
    return {
      ...decoded,
      duplicate: true,
    };
  }

  const state = parseBattleState(parsed.state_json);
  if (parsed.revision !== state.revision) {
    return {
      accepted: false,
      duplicate: false,
      revision: parsed.revision,
      match: state,
      events: [],
      reason: "Match revision mismatch",
    };
  }

  if (parsed.status !== "in_progress") {
    return {
      accepted: false,
      duplicate: false,
      revision: state.revision,
      match: state,
      events: [],
      reason: "Match is not active",
    };
  }

  if (envelope.expectedRevision !== state.revision) {
    return {
      accepted: false,
      duplicate: false,
      revision: state.revision,
      match: state,
      events: [],
      reason: "Revision mismatch",
    };
  }

  const activeUnit = getUnitById(state, state.turn.activeUnitId);
  if (!activeUnit || !activeUnit.alive || activeUnit.side !== actorSide) {
    return {
      accepted: false,
      duplicate: false,
      revision: state.revision,
      match: state,
      events: [],
      reason: "Not your turn",
    };
  }

  const command: BattleCommand = envelope.command;
  const commandKind: BattleCommandKind = command.type;
  if (command.unitId !== state.turn.activeUnitId) {
    return {
      accepted: false,
      duplicate: false,
      revision: state.revision,
      match: state,
      events: [],
      reason: "Wrong unit for current turn",
    };
  }

  const resolved =
    commandKind === "move"
      ? resolveMovement(state, (command as BattleMoveCommand).unitId, (command as BattleMoveCommand).path)
      : command.type === "wait"
        ? resolveWait(state, (command as BattleWaitCommand).unitId)
        : resolveUseAction(state, actorSide, command as BattleUseActionCommand);

  if (!resolved.accepted) {
    const failure = resolved as { accepted: false; reason: string };
    return {
      accepted: false,
      duplicate: false,
      revision: state.revision,
      match: state,
      events: [],
      reason: failure.reason,
    };
  }

  state.revision += 1;
  const emittedEvents: BattleTurnEvent[] = [];
  if (resolved.events.length) {
    for (const event of resolved.events) {
      const payload = { ...event.payload, matchId, actorSide };
      emitBattleEvent(matchId, state.revision, event.topic, payload);
      emittedEvents.push({ topic: event.topic, payload: payload });
    }
  }

  const winner = detectWinnerSide(state);
  if (winner) {
    state.status = "completed";
    state.result = {
      winner,
      reason: "elimination",
      completedAt: new Date().toISOString(),
    };
  }

  if (command.type === "wait" || (state.turn.movePointsRemaining <= 0 && !state.turn.actionAvailable)) {
    if (command.type === "wait") {
      emitBattleEvent(matchId, state.revision, "battle.turn.ended", {
        matchId,
        actorSide,
        unitId: command.unitId,
      });
      emittedEvents.push({
        topic: "battle.turn.ended",
        payload: { matchId, actorSide, unitId: command.unitId },
      });
    }

    advanceTurn(state);
    emitBattleEvent(matchId, state.revision, "battle.turn.started", {
      matchId,
      actorSide,
      unitId: state.turn.activeUnitId,
      round: state.turn.round,
      index: state.turn.activeIndex,
    });
    emittedEvents.push({
      topic: "battle.turn.started",
      payload: {
        matchId,
        actorSide,
        unitId: state.turn.activeUnitId,
        round: state.turn.round,
        index: state.turn.activeIndex,
      },
    });
  }

  if (state.status === "completed") {
    const completion = state.result;
    emitBattleEvent(matchId, state.revision, "battle.completed", {
      matchId,
      winner: completion?.winner ?? winner,
      reason: completion?.reason ?? "elimination",
      completedAt: completion?.completedAt ?? new Date().toISOString(),
    });
    emittedEvents.push({
      topic: "battle.completed",
      payload: {
        matchId,
        winner: completion?.winner ?? winner,
        reason: completion?.reason ?? "elimination",
        completedAt: completion?.completedAt ?? new Date().toISOString(),
      },
    });
  }

  const result: BattleCommandResult = {
    accepted: true,
    duplicate: false,
    revision: state.revision,
    match: state,
    events: emittedEvents,
  };

  const tx = db.transaction(() => {
    updateBattleMatchStmt.run(state.revision, serializeBattleState(state), state.status, matchId);
    insertBattleCommandStmt.run(matchId, envelope.clientActionId, JSON.stringify(result));
  });
  tx();

  return result;
};

export const createBattleMatch = (input: BattleCreateInput): TacticalBattle => {
  const setPiece = getSetPieceById(input.setPieceId);
  if (!setPiece) {
    throw new Error("Set piece not found");
  }

  const state = buildBattleSnapshotFromSetPiece(setPiece);
  const createdMatchId = Number(createBattleMatchStmt.run(input.setPieceId, serializeBattleState(state)).lastInsertRowid);

  const matchRow = getBattleMatchStmt.get(createdMatchId) as BattleMatchRow | null;
  if (!matchRow) {
    throw new Error("Failed to load created match");
  }

  const match = parseBattleState(matchRow.state_json);
  match.id = createdMatchId;
  updateBattleMatchStmt.run(match.revision, serializeBattleState(match), match.status, match.id);

  emitBattleEvent(match.id, match.revision, "battle.created", { matchId: match.id, setPieceId: input.setPieceId });
  return match;
};

export const getBattleMatch = (matchId: number): TacticalBattle | null => {
  const match = getBattleMatchStmt.get(matchId) as BattleMatchRow | null;
  if (!match) {
    return null;
  }

  const parsed = parseBattleState(match.state_json);
  parsed.id = match.id;
  return parsed;
};

export const listBattleMatches = (): BattleMatchSummary[] => {
  const rows = db.prepare("SELECT id, set_piece_id, revision, status, created_at, updated_at FROM battle_matches ORDER BY created_at DESC, id DESC").all() as {
    id: number;
    set_piece_id: number;
    revision: number;
    status: "in_progress" | "completed";
    created_at: string;
    updated_at: string;
  }[];
  return rows.map(row => ({
    id: Number(row.id),
    setPieceId: Number(row.set_piece_id),
    revision: Number(row.revision),
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
};

export const listBattleEvents = (matchId: number, afterEventId = 0) => {
  const rows = listBattleEventsStmt.all(matchId, afterEventId) as BattleEventRow[];
  return parseBattleEvents(rows);
};

const seedClasses = db.transaction(() => {
  insertClassStmt.run("archer", "Archer", "Ranged striker with reach and reposition tools.", 70, 6);
  insertClassStmt.run("knight", "Knight", "Frontline defender with zone control.", 100, 5);
  insertClassStmt.run("mage", "Mage", "Area damage and utility caster.", 60, 7);

  insertAbilityStmt.run(
    "archer-volley",
    "archer",
    "Volley",
    "Fire a spread of arrows at a distant target lane.",
    2,
    5,
    2,
    "enemy"
  );
  insertAbilityStmt.run(
    "archer-hawk-eye",
    "archer",
    "Hawk Eye",
    "Increase critical chance for the next attack.",
    0,
    0,
    1,
    "self"
  );
  insertAbilityStmt.run(
    "knight-shield-bash",
    "knight",
    "Shield Bash",
    "Deal damage and push an adjacent enemy.",
    1,
    1,
    2,
    "enemy"
  );
  insertAbilityStmt.run(
    "knight-guard-stance",
    "knight",
    "Guard Stance",
    "Reduce incoming damage and hold chokepoints.",
    0,
    0,
    1,
    "self"
  );
  insertAbilityStmt.run(
    "mage-ember-burst",
    "mage",
    "Ember Burst",
    "Explosive fire spell with small splash radius.",
    2,
    4,
    3,
    "tile"
  );
  insertAbilityStmt.run(
    "mage-mana-surge",
    "mage",
    "Mana Surge",
    "Restore AP to an allied unit.",
    1,
    3,
    2,
    "ally"
  );
});

const ensureStarterMap = () => {
  const existing = db.prepare("SELECT COUNT(*) AS count FROM maps").get() as { count: number };
  if (Number(existing.count) > 0) {
    return;
  }

  createMap({
    name: "Frontier Plain",
    width: 12,
    height: 12,
    defaultTileType: "grass",
    defaultElevation: 0,
  });
};

seedClasses();
ensureStarterMap();

export const resetDatabaseForTests = () => {
  db.exec(`
    DELETE FROM battle_events;
    DELETE FROM battle_commands;
    DELETE FROM battle_matches;
    DELETE FROM match_set_pieces;
    DELETE FROM map_tiles;
    DELETE FROM maps;
    DELETE FROM abilities;
    DELETE FROM classes;
  `);
  seedClasses();
  ensureStarterMap();
};

export const listClassesWithAbilities = (): ClassDefinition[] => {
  const rows = classListStmt.all() as ClassRow[];
  const byClass = new Map<string, ClassDefinition>();

  for (const row of rows) {
    if (!byClass.has(row.class_id)) {
      byClass.set(row.class_id, {
        id: row.class_id,
        name: row.class_name,
        description: row.class_description,
        baseHp: Number(row.base_hp),
        baseAp: Number(row.base_ap),
        abilities: [],
      });
    }

    if (row.ability_id) {
      byClass.get(row.class_id)?.abilities.push({
        id: row.ability_id,
        name: row.ability_name,
        description: row.ability_description,
        rangeMin: Number(row.range_min),
        rangeMax: Number(row.range_max),
        apCost: Number(row.ap_cost),
        targetType: row.target_type,
      });
    }
  }

  return [...byClass.values()];
};
