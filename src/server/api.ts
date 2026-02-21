import { swaggerUI } from "@hono/swagger-ui";
import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi";
import path from "node:path";
import {
  createMap,
  createSetPiece,
  createBattleMatch,
  getMapById,
  getSetPieceById,
  updateSetPiece,
  listClassesWithAbilities,
  getBattleMatch,
  listBattleMatches,
  submitBattleCommand,
  listBattleEvents,
  listMaps,
  listSetPieces,
  upsertMapTiles,
} from "./db";
import { eventBus } from "./events";
import { TILE_TYPES } from "../shared/game-types";

const TileTypeSchema = z.enum(TILE_TYPES).openapi("TileType");

const MapTileSchema = z
  .object({
    x: z.number().int().min(0),
    y: z.number().int().min(0),
    tileType: TileTypeSchema,
    elevation: z.number().int().min(0).max(10),
  })
  .openapi("MapTile");

const MapSummarySchema = z
  .object({
    id: z.number().int(),
    name: z.string(),
    width: z.number().int(),
    height: z.number().int(),
    updatedAt: z.string(),
  })
  .openapi("MapSummary");

const TacticalMapSchema = MapSummarySchema.extend({
  tiles: z.array(MapTileSchema),
}).openapi("TacticalMap");

const PlayerSideSchema = z.enum(["player1", "player2"]).openapi("PlayerSide");
const SetPieceUnitPlacementSchema = z
  .object({
    side: PlayerSideSchema,
    classId: z.string().min(1),
    x: z.number().int().min(0),
    y: z.number().int().min(0),
  })
  .openapi("SetPieceUnitPlacement");

const SetPieceSummarySchema = z
  .object({
    id: z.number().int(),
    name: z.string(),
    playerOneName: z.string(),
    playerTwoName: z.string(),
    mapId: z.number().int(),
    mapName: z.string(),
    unitCount: z.number().int().min(0),
    createdAt: z.string(),
  })
  .openapi("SetPieceSummary");

const MatchSetPieceSchema = SetPieceSummarySchema.extend({
  mapSnapshot: TacticalMapSchema,
  unitPlacements: z.array(SetPieceUnitPlacementSchema),
}).openapi("MatchSetPiece");

const BattleInventoryItemSchema = z
  .object({
    itemId: z.string(),
    count: z.number().int().min(0),
  })
  .openapi("BattleInventoryItem");

const BattleUnitSchema = z
  .object({
    id: z.number().int(),
    side: PlayerSideSchema,
    classId: z.string(),
    x: z.number().int(),
    y: z.number().int(),
    hp: z.number().int().min(0),
    maxHp: z.number().int().min(1),
    ap: z.number().int().min(0),
    maxAp: z.number().int().min(1),
    alive: z.boolean(),
    weaponId: z.string(),
    movePointsRemaining: z.number().int().min(0),
    movePointsMax: z.number().int().min(1),
    inventory: z.array(BattleInventoryItemSchema),
  })
  .openapi("BattleUnit");

const BattleTurnSchema = z
  .object({
    activeUnitId: z.number().int().min(1),
    initiative: z.array(z.number().int().min(1)),
    activeIndex: z.number().int().min(0),
    round: z.number().int().min(1),
    movePointsRemaining: z.number().int().min(0),
    actionAvailable: z.boolean(),
  })
  .openapi("BattleTurnState");

const BattleResultSchema = z
  .object({
    winner: PlayerSideSchema,
    reason: z.literal("elimination"),
    completedAt: z.string(),
  })
  .openapi("BattleResult");

const TacticalBattleSchema = z
  .object({
    id: z.number().int().min(1),
    setPieceId: z.number().int().min(1),
    status: z.enum(["in_progress", "completed"]),
    result: BattleResultSchema.optional(),
    revision: z.number().int().min(0),
    mapSnapshot: TacticalMapSchema,
    turn: BattleTurnSchema,
    units: z.array(BattleUnitSchema),
  })
  .openapi("TacticalBattle");

const BattleMatchSummarySchema = z
  .object({
    id: z.number().int().min(1),
    setPieceId: z.number().int().min(1),
    revision: z.number().int().min(0),
    status: z.enum(["in_progress", "completed"]),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .openapi("BattleMatchSummary");

const BattleWeaponActionSchema = z.object({
  actionKind: z.literal("weapon"),
  weaponId: z.string().min(1),
  targetUnitId: z.number().int().min(1),
}).openapi("BattleWeaponAction");

const BattleAbilityActionSchema = z
  .object({
    actionKind: z.literal("ability"),
    abilityId: z.string().min(1),
    targetType: z.enum(["enemy", "ally", "tile", "self"]),
    targetUnitId: z.number().int().min(1).optional(),
    targetTile: z
      .object({
        x: z.number().int().min(0),
        y: z.number().int().min(0),
      })
      .optional(),
  })
  .openapi("BattleAbilityAction");

const BattleItemActionSchema = z
  .object({
    actionKind: z.literal("item"),
    itemId: z.string().min(1),
    targetType: z.enum(["unit", "self"]),
    targetUnitId: z.number().int().min(1).optional(),
  })
  .openapi("BattleItemAction");

const BattleMoveCommandSchema = z
  .object({
    type: z.literal("move"),
    unitId: z.number().int().min(1),
    path: z.array(
      z.object({
        x: z.number().int().min(0),
        y: z.number().int().min(0),
      })
    ),
  })
  .openapi("BattleMoveCommand");

const BattleUseActionCommandSchema = z
  .object({
    type: z.literal("useAction"),
    unitId: z.number().int().min(1),
    action: z.discriminatedUnion("actionKind", [BattleWeaponActionSchema, BattleAbilityActionSchema, BattleItemActionSchema]),
  })
  .openapi("BattleUseActionCommand");

const BattleWaitCommandSchema = z
  .object({
    type: z.literal("wait"),
    unitId: z.number().int().min(1),
  })
  .openapi("BattleWaitCommand");

const BattleCommandSchema = z.discriminatedUnion("type", [
  BattleMoveCommandSchema,
  BattleUseActionCommandSchema,
  BattleWaitCommandSchema,
]);

const BattleCommandEnvelopeSchema = z
  .object({
    actorSide: PlayerSideSchema,
    clientActionId: z.string().min(1),
    expectedRevision: z.number().int().min(0),
    command: BattleCommandSchema,
  })
  .openapi("BattleCommandEnvelope");

const BattleTurnEventSchema = z
  .object({
    topic: z.string(),
    payload: z.record(z.string(), z.unknown()),
  })
  .openapi("BattleTurnEvent");

const BattleCommandResultSchema = z
  .object({
    accepted: z.boolean(),
    duplicate: z.boolean(),
    revision: z.number().int().min(0),
    match: TacticalBattleSchema,
    events: z.array(BattleTurnEventSchema),
    reason: z.string().optional(),
  })
  .openapi("BattleCommandResult");

const BattleEventPayloadSchema = z
  .object({
    id: z.number().int().min(1),
    topic: z.string(),
    revision: z.number().int().min(0),
    payload: z.record(z.string(), z.unknown()),
  })
  .openapi("BattleMatchEvent");

const AbilitySchema = z
  .object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    rangeMin: z.number().int(),
    rangeMax: z.number().int(),
    apCost: z.number().int(),
    targetType: z.enum(["enemy", "ally", "self", "tile"]),
  })
  .openapi("Ability");

const ClassSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    baseHp: z.number().int(),
    baseAp: z.number().int(),
    abilities: z.array(AbilitySchema),
  })
  .openapi("ClassDefinition");

const ErrorSchema = z
  .object({
    message: z.string(),
  })
  .openapi("Error");

const CreateMapBodySchema = z
  .object({
    name: z.string().min(1).max(80),
    width: z.number().int().min(4).max(40),
    height: z.number().int().min(4).max(40),
    defaultTileType: TileTypeSchema.default("grass"),
    defaultElevation: z.number().int().min(0).max(10).default(0),
  })
  .openapi("CreateMapBody");

const UpdateTilesBodySchema = z
  .object({
    tiles: z.array(MapTileSchema).min(1).max(1600),
  })
  .openapi("UpdateTilesBody");

const CreateSetPieceBodySchema = z
  .object({
    name: z.string().min(1).max(120),
    playerOneName: z.string().min(1).max(80),
    playerTwoName: z.string().min(1).max(80),
    mapId: z.number().int().positive(),
    unitPlacements: z.array(SetPieceUnitPlacementSchema).max(400).default([]),
  })
  .openapi("CreateSetPieceBody");

const EventPayloadSchema = z
  .object({
    topic: z.string().min(1),
    source: z.string().min(1).default("ui"),
    payload: z.record(z.string(), z.unknown()),
  })
  .openapi("EventPayload");

const EventEnvelopeSchema = z
  .object({
    id: z.string(),
    topic: z.string(),
    source: z.string(),
    occurredAt: z.string(),
    payload: z.unknown(),
  })
  .openapi("EventEnvelope");

const TILE_ART_STYLES = new Set(["pixel", "painted"]);
const TILE_TYPE_SET = new Set<string>(TILE_TYPES);
const TILE_ASSET_EXTENSIONS = ["png", "jpg", "jpeg", "webp"] as const;
const COMMAND_WINDOW_MS = 5000;
const COMMAND_MAX_PER_WINDOW = 25;
const commandRateWindow = new Map<string, { windowStart: number; count: number }>();

const allowCommandForWindow = (key: string): boolean => {
  const now = Date.now();
  const current = commandRateWindow.get(key);
  if (!current || now - current.windowStart >= COMMAND_WINDOW_MS) {
    commandRateWindow.set(key, { windowStart: now, count: 1 });
    return true;
  }

  if (current.count >= COMMAND_MAX_PER_WINDOW) {
    return false;
  }

  current.count += 1;
  return true;
};

export const detectImageContentType = async (file: Blob, fallbackType: string): Promise<string> => {
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
    return "image/jpeg";
  }

  if (
    header.length >= 8 &&
    header[0] === 0x89 &&
    header[1] === 0x50 &&
    header[2] === 0x4e &&
    header[3] === 0x47 &&
    header[4] === 0x0d &&
    header[5] === 0x0a &&
    header[6] === 0x1a &&
    header[7] === 0x0a
  ) {
    return "image/png";
  }

  if (
    header.length >= 12 &&
    header[0] === 0x52 &&
    header[1] === 0x49 &&
    header[2] === 0x46 &&
    header[3] === 0x46 &&
    header[8] === 0x57 &&
    header[9] === 0x45 &&
    header[10] === 0x42 &&
    header[11] === 0x50
  ) {
    return "image/webp";
  }

  return fallbackType;
};

export const apiApp = new OpenAPIHono();

apiApp.doc("/api/openapi.json", {
  openapi: "3.1.0",
  info: {
    title: "Tactical RPG API",
    version: "0.1.0",
    description: "Map-builder-first backend for a tactical RPG using Hono, SQLite, OpenAPI, and WebSockets.",
  },
});

apiApp.get("/api/docs", swaggerUI({ url: "/api/openapi.json" }));

apiApp.get("/api/assets/tiles/:style/:tileType", async c => {
  const style = c.req.param("style");
  const rawTileType = c.req.param("tileType");
  const tileType = rawTileType.endsWith(".png") ? rawTileType.slice(0, -4) : rawTileType;

  if (!TILE_ART_STYLES.has(style) || !TILE_TYPE_SET.has(tileType)) {
    return c.json({ message: "Tile asset not found" }, 404);
  }

  for (const extension of TILE_ASSET_EXTENSIONS) {
    const filePath = path.resolve(process.cwd(), "data", "tile-textures", style, `${tileType}.${extension}`);
    const file = Bun.file(filePath);
    if (!(await file.exists())) {
      continue;
    }

    const fallbackType =
      extension === "png" ? "image/png" : extension === "webp" ? "image/webp" : "image/jpeg";
    const contentType = await detectImageContentType(file, fallbackType);

    return new Response(file, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  return c.json({ message: "Tile asset not found" }, 404);
});

const healthRoute = createRoute({
  method: "get",
  path: "/api/health",
  tags: ["System"],
  responses: {
    200: {
      description: "Service status",
      content: {
        "application/json": {
          schema: z.object({ status: z.literal("ok") }),
        },
      },
    },
  },
});

apiApp.openapi(healthRoute, c => {
  return c.json({ status: "ok" }, 200);
});

const listMapsRoute = createRoute({
  method: "get",
  path: "/api/maps",
  tags: ["Maps"],
  responses: {
    200: {
      description: "List maps",
      content: {
        "application/json": {
          schema: z.array(MapSummarySchema),
        },
      },
    },
  },
});

apiApp.openapi(listMapsRoute, c => {
  return c.json(listMaps(), 200);
});

const getMapRoute = createRoute({
  method: "get",
  path: "/api/maps/{mapId}",
  tags: ["Maps"],
  request: {
    params: z.object({
      mapId: z.coerce.number().int().positive(),
    }),
  },
  responses: {
    200: {
      description: "Map detail",
      content: {
        "application/json": {
          schema: TacticalMapSchema,
        },
      },
    },
    404: {
      description: "Map not found",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
  },
});

apiApp.openapi(getMapRoute, c => {
  const { mapId } = c.req.valid("param");
  const map = getMapById(mapId);

  if (!map) {
    return c.json({ message: "Map not found" }, 404);
  }

  return c.json(map, 200);
});

const createMapRoute = createRoute({
  method: "post",
  path: "/api/maps",
  tags: ["Maps"],
  request: {
    body: {
      required: true,
      content: {
        "application/json": {
          schema: CreateMapBodySchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: "Map created",
      content: {
        "application/json": {
          schema: TacticalMapSchema,
        },
      },
    },
  },
});

apiApp.openapi(createMapRoute, c => {
  const body = c.req.valid("json");
  const created = createMap(body);

  eventBus.publish(
    "map.created",
    {
      mapId: created.id,
      name: created.name,
      width: created.width,
      height: created.height,
    },
    "api"
  );

  return c.json(created, 201);
});

const updateTilesRoute = createRoute({
  method: "put",
  path: "/api/maps/{mapId}/tiles",
  tags: ["Maps"],
  request: {
    params: z.object({
      mapId: z.coerce.number().int().positive(),
    }),
    body: {
      required: true,
      content: {
        "application/json": {
          schema: UpdateTilesBodySchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "Tiles updated",
      content: {
        "application/json": {
          schema: z.object({ success: z.literal(true) }),
        },
      },
    },
    400: {
      description: "Validation failure",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
    404: {
      description: "Map not found",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
  },
});

apiApp.openapi(updateTilesRoute, c => {
  const { mapId } = c.req.valid("param");
  const body = c.req.valid("json");

  const map = getMapById(mapId);
  if (!map) {
    return c.json({ message: "Map not found" }, 404);
  }

  const seen = new Set<string>();
  for (const tile of body.tiles) {
    if (tile.x >= map.width || tile.y >= map.height) {
      return c.json({ message: "One or more tile coordinates are outside map bounds" }, 400);
    }

    const key = `${tile.x}:${tile.y}`;
    if (seen.has(key)) {
      return c.json({ message: "Duplicate tile coordinates in payload" }, 400);
    }

    seen.add(key);
  }

  upsertMapTiles(mapId, body.tiles);

  eventBus.publish(
    "map.tiles.updated",
    {
      mapId,
      changedTileCount: body.tiles.length,
    },
    "api"
  );

  return c.json({ success: true as const }, 200);
});

const listSetPiecesRoute = createRoute({
  method: "get",
  path: "/api/set-pieces",
  tags: ["SetPieces"],
  responses: {
    200: {
      description: "List match set pieces",
      content: {
        "application/json": {
          schema: z.array(SetPieceSummarySchema),
        },
      },
    },
  },
});

apiApp.openapi(listSetPiecesRoute, c => {
  return c.json(listSetPieces(), 200);
});

const getSetPieceRoute = createRoute({
  method: "get",
  path: "/api/set-pieces/{setPieceId}",
  tags: ["SetPieces"],
  request: {
    params: z.object({
      setPieceId: z.coerce.number().int().positive(),
    }),
  },
  responses: {
    200: {
      description: "Set piece detail",
      content: {
        "application/json": {
          schema: MatchSetPieceSchema,
        },
      },
    },
    404: {
      description: "Set piece not found",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
  },
});

apiApp.openapi(getSetPieceRoute, c => {
  const { setPieceId } = c.req.valid("param");
  const setPiece = getSetPieceById(setPieceId);
  if (!setPiece) {
    return c.json({ message: "Set piece not found" }, 404);
  }

  return c.json(setPiece, 200);
});

const createSetPieceRoute = createRoute({
  method: "post",
  path: "/api/set-pieces",
  tags: ["SetPieces"],
  request: {
    body: {
      required: true,
      content: {
        "application/json": {
          schema: CreateSetPieceBodySchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: "Set piece created",
      content: {
        "application/json": {
          schema: MatchSetPieceSchema,
        },
      },
    },
    400: {
      description: "Validation failure",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
    404: {
      description: "Map not found",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
  },
});

apiApp.openapi(createSetPieceRoute, c => {
  const body = c.req.valid("json");
  const map = getMapById(body.mapId);
  if (!map) {
    return c.json({ message: "Map not found" }, 404);
  }

  let created: ReturnType<typeof createSetPiece>;
  try {
    created = createSetPiece(body);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid set piece configuration";
    if (message === "Map not found") {
      return c.json({ message }, 404);
    }

    return c.json({ message }, 400);
  }

  eventBus.publish(
    "set-piece.created",
    {
      setPieceId: created.id,
      name: created.name,
      mapId: created.mapId,
      playerOneName: created.playerOneName,
      playerTwoName: created.playerTwoName,
      unitCount: created.unitPlacements.length,
    },
    "api"
  );

  return c.json(created, 201);
});

const updateSetPieceRoute = createRoute({
  method: "put",
  path: "/api/set-pieces/{setPieceId}",
  tags: ["SetPieces"],
  request: {
    params: z.object({
      setPieceId: z.coerce.number().int().positive(),
    }),
    body: {
      required: true,
      content: {
        "application/json": {
          schema: CreateSetPieceBodySchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "Set piece updated",
      content: {
        "application/json": {
          schema: MatchSetPieceSchema,
        },
      },
    },
    400: {
      description: "Validation failure",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
    404: {
      description: "Set piece or map not found",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
  },
});

apiApp.openapi(updateSetPieceRoute, c => {
  const { setPieceId } = c.req.valid("param");
  const body = c.req.valid("json");

  let updated: ReturnType<typeof updateSetPiece>;
  try {
    updated = updateSetPiece(setPieceId, body);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid set piece configuration";
    if (message === "Set piece not found" || message === "Map not found") {
      return c.json({ message }, 404);
    }

    return c.json({ message }, 400);
  }

  eventBus.publish(
    "set-piece.updated",
    {
      setPieceId: updated.id,
      name: updated.name,
      mapId: updated.mapId,
      playerOneName: updated.playerOneName,
      playerTwoName: updated.playerTwoName,
      unitCount: updated.unitPlacements.length,
    },
    "api"
  );

  return c.json(updated, 200);
});

const classListRoute = createRoute({
  method: "get",
  path: "/api/classes",
  tags: ["Gameplay"],
  responses: {
    200: {
      description: "Class and ability definitions",
      content: {
        "application/json": {
          schema: z.array(ClassSchema),
        },
      },
    },
  },
});

apiApp.openapi(classListRoute, c => {
  return c.json(listClassesWithAbilities(), 200);
});

const listBattleMatchesRoute = createRoute({
  method: "get",
  path: "/api/battle-matches",
  tags: ["Battle"],
  responses: {
    200: {
      description: "List battle matches",
      content: {
        "application/json": {
          schema: z.array(BattleMatchSummarySchema),
        },
      },
    },
  },
});

apiApp.openapi(listBattleMatchesRoute, c => {
  return c.json(listBattleMatches(), 200);
});

const createBattleMatchRoute = createRoute({
  method: "post",
  path: "/api/battle-matches",
  tags: ["Battle"],
  request: {
    body: {
      required: true,
      content: {
        "application/json": {
          schema: z.object({ setPieceId: z.number().int().min(1) }).openapi("CreateBattleMatchBody"),
        },
      },
    },
  },
  responses: {
    201: {
      description: "Battle match created",
      content: {
        "application/json": {
          schema: TacticalBattleSchema,
        },
      },
    },
    400: {
      description: "Validation failure",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
    404: {
      description: "Set piece not found",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
  },
});

apiApp.openapi(createBattleMatchRoute, c => {
  const body = c.req.valid("json");
  const parsedBody = z.object({ setPieceId: z.coerce.number().int().min(1) }).safeParse(body);
  if (!parsedBody.success) {
    return c.json({ message: "Invalid request body" }, 400);
  }

  try {
    const match = createBattleMatch({ setPieceId: parsedBody.data.setPieceId });
    eventBus.publish("battle.created", { matchId: match.id, setPieceId: match.setPieceId }, "api");
    return c.json(match, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create battle";
    if (message === "Set piece not found") {
      return c.json({ message }, 404);
    }
    return c.json({ message }, 400);
  }
});

const getBattleMatchRoute = createRoute({
  method: "get",
  path: "/api/battle-matches/{matchId}",
  tags: ["Battle"],
  request: {
    params: z.object({
      matchId: z.coerce.number().int().positive(),
    }),
  },
  responses: {
    200: {
      description: "Battle match state",
      content: {
        "application/json": {
          schema: TacticalBattleSchema,
        },
      },
    },
    404: {
      description: "Match not found",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
  },
});

apiApp.openapi(getBattleMatchRoute, c => {
  const { matchId } = c.req.valid("param");
  const match = getBattleMatch(matchId);
  if (!match) {
    return c.json({ message: "Match not found" }, 404);
  }

  return c.json(match, 200);
});

const postBattleCommandRoute = createRoute({
  method: "post",
  path: "/api/battle-matches/{matchId}/commands",
  tags: ["Battle"],
  request: {
    params: z.object({
      matchId: z.coerce.number().int().positive(),
    }),
    body: {
      required: true,
      content: {
        "application/json": {
          schema: BattleCommandEnvelopeSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "Command accepted/rejected",
      content: {
        "application/json": {
          schema: BattleCommandResultSchema,
        },
      },
    },
    401: {
      description: "Missing or invalid authenticated player side",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
    403: {
      description: "Authenticated side does not match actor side",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
    429: {
      description: "Command rate limit exceeded",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
    404: {
      description: "Match not found",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
    500: {
      description: "Unexpected error",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
  },
});

apiApp.openapi(postBattleCommandRoute, c => {
  const { matchId } = c.req.valid("param");
  const envelope = c.req.valid("json");
  const headerSide = c.req.header("x-player-side");
  if (headerSide !== "player1" && headerSide !== "player2") {
    return c.json({ message: "Missing or invalid x-player-side header" }, 401);
  }

  if (envelope.actorSide !== headerSide) {
    return c.json({ message: "actorSide does not match authenticated side" }, 403);
  }

  const rateLimitKey = `${matchId}:${headerSide}`;
  if (!allowCommandForWindow(rateLimitKey)) {
    return c.json({ message: "Rate limit exceeded for battle commands" }, 429);
  }

  const startedAt = performance.now();
  let result: ReturnType<typeof submitBattleCommand>;
  try {
    result = submitBattleCommand(matchId, headerSide, envelope);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to submit command";
    if (message === "Match not found") {
      return c.json({ message }, 404);
    }

    return c.json({ message }, 500);
  }

  for (const event of result.events) {
    eventBus.publishToMatch(matchId, event.topic, event.payload, "battle");
  }

  console.info(
    JSON.stringify({
      topic: "battle.command",
      matchId,
      actorSide: headerSide,
      accepted: result.accepted,
      duplicate: result.duplicate,
      reason: result.reason ?? null,
      revision: result.revision,
      latencyMs: Math.round((performance.now() - startedAt) * 100) / 100,
    })
  );

  return c.json(result, 200);
});

const listBattleEventsRoute = createRoute({
  method: "get",
  path: "/api/battle-matches/{matchId}/events",
  tags: ["Battle"],
  request: {
    params: z.object({
      matchId: z.coerce.number().int().positive(),
    }),
    query: z.object({
      afterEventId: z
        .string()
        .transform(value => Number.parseInt(value, 10))
        .pipe(z.number().int().min(0))
        .optional(),
    }),
  },
  responses: {
    200: {
      description: "Match event log",
      content: {
        "application/json": {
          schema: z.array(BattleEventPayloadSchema),
        },
      },
    },
    404: {
      description: "Match not found",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
  },
});

apiApp.openapi(listBattleEventsRoute, c => {
  const { matchId } = c.req.valid("param");
  const query = c.req.valid("query");
  const match = getBattleMatch(matchId);
  if (!match) {
    return c.json({ message: "Match not found" }, 404);
  }

  const afterEventIdNumber = query.afterEventId;
  const matchEvents = listBattleEvents(matchId, afterEventIdNumber ?? 0);
  return c.json(matchEvents, 200);
});

const emitEventRoute = createRoute({
  method: "post",
  path: "/api/events",
  tags: ["Events"],
  request: {
    body: {
      required: true,
      content: {
        "application/json": {
          schema: EventPayloadSchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: "Event emitted",
      content: {
        "application/json": {
          schema: EventEnvelopeSchema,
        },
      },
    },
  },
});

apiApp.openapi(emitEventRoute, c => {
  const { topic, payload, source } = c.req.valid("json");
  const event = eventBus.publish(topic, payload, source);
  return c.json(event, 201);
});
