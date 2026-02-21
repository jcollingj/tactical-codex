import { beforeEach, describe, expect, test } from "bun:test";
import { apiApp, detectImageContentType } from "./api";
import { getMapById, listMaps, resetDatabaseForTests } from "./db";

beforeEach(() => {
  resetDatabaseForTests();
});

const getStarterMapId = () => {
  const starter = listMaps().find(map => map.name === "Frontier Plain");
  if (!starter) {
    throw new Error("Starter map is missing");
  }

  return starter.id;
};

describe("api routes", () => {
  test("GET /api/health returns ok", async () => {
    const response = await apiApp.request("/api/health");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
  });

  test("GET /api/classes returns tactical starter classes", async () => {
    const response = await apiApp.request("/api/classes");
    expect(response.status).toBe(200);

    const payload = (await response.json()) as Array<{ id: string; abilities: unknown[] }>;
    expect(payload.map(item => item.id).sort()).toEqual(["archer", "knight", "mage"]);
    expect(payload.every(item => item.abilities.length > 0)).toBe(true);
  });

  test("POST /api/maps creates a map and GET /api/maps/{id} fetches it", async () => {
    const createResponse = await apiApp.request("/api/maps", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Arena",
        width: 6,
        height: 6,
        defaultTileType: "grass",
        defaultElevation: 3,
      }),
    });

    expect(createResponse.status).toBe(201);
    const created = (await createResponse.json()) as { id: number; tiles: Array<{ elevation: number }> };
    expect(created.tiles).toHaveLength(36);
    expect(created.tiles.every(tile => tile.elevation === 3)).toBe(true);

    const mapResponse = await apiApp.request(`/api/maps/${created.id}`);
    expect(mapResponse.status).toBe(200);

    const loaded = (await mapResponse.json()) as { id: number; name: string };
    expect(loaded.id).toBe(created.id);
    expect(loaded.name).toBe("Arena");
  });

  test("PUT /api/maps/{id}/tiles rejects out-of-bounds coordinates", async () => {
    const starterMapId = getStarterMapId();
    const response = await apiApp.request(`/api/maps/${starterMapId}/tiles`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        tiles: [{ x: 99, y: 99, tileType: "water", elevation: 0 }],
      }),
    });

    expect(response.status).toBe(400);
    const payload = (await response.json()) as { message: string };
    expect(payload.message).toContain("outside map bounds");
  });

  test("PUT /api/maps/{id}/tiles persists tile updates", async () => {
    const starterMapId = getStarterMapId();
    const updateResponse = await apiApp.request(`/api/maps/${starterMapId}/tiles`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        tiles: [{ x: 0, y: 0, tileType: "water", elevation: 2 }],
      }),
    });

    expect(updateResponse.status).toBe(200);

    const map = getMapById(starterMapId);
    expect(map).not.toBeNull();
    const tile = map?.tiles.find(entry => entry.x === 0 && entry.y === 0);

    expect(tile?.tileType).toBe("water");
    expect(tile?.elevation).toBe(2);
  });

  test("POST /api/events returns an event envelope", async () => {
    const response = await apiApp.request("/api/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        topic: "combat.turn.started",
        source: "test-suite",
        payload: { turn: 1 },
      }),
    });

    expect(response.status).toBe(201);

    const payload = (await response.json()) as {
      id: string;
      topic: string;
      source: string;
      occurredAt: string;
      payload: { turn: number };
    };

    expect(payload.id.length).toBeGreaterThan(0);
    expect(payload.topic).toBe("combat.turn.started");
    expect(payload.source).toBe("test-suite");
    expect(payload.payload.turn).toBe(1);
    expect(new Date(payload.occurredAt).toString()).not.toBe("Invalid Date");
  });

  test("POST /api/set-pieces creates a match preset with players and map snapshot", async () => {
    const starterMapId = getStarterMapId();

    const response = await apiApp.request("/api/set-pieces", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Ranked Opener",
        playerOneName: "Player 1",
        playerTwoName: "Player 2",
        mapId: starterMapId,
        unitPlacements: [
          { side: "player1", classId: "knight", x: 1, y: 1 },
          { side: "player2", classId: "mage", x: 4, y: 4 },
        ],
      }),
    });

    expect(response.status).toBe(201);

    const payload = (await response.json()) as {
      id: number;
      name: string;
      playerOneName: string;
      playerTwoName: string;
      mapId: number;
      unitPlacements: Array<{ side: "player1" | "player2"; classId: string; x: number; y: number }>;
      mapSnapshot: { id: number; tiles: unknown[] };
    };

    expect(payload.name).toBe("Ranked Opener");
    expect(payload.playerOneName).toBe("Player 1");
    expect(payload.playerTwoName).toBe("Player 2");
    expect(payload.mapId).toBe(starterMapId);
    expect(payload.unitPlacements).toEqual([
      { side: "player1", classId: "knight", x: 1, y: 1 },
      { side: "player2", classId: "mage", x: 4, y: 4 },
    ]);
    expect(payload.mapSnapshot.id).toBe(starterMapId);
    expect(payload.mapSnapshot.tiles.length).toBeGreaterThan(0);
  });

  test("GET /api/set-pieces lists created match presets", async () => {
    const starterMapId = getStarterMapId();

    const createResponse = await apiApp.request("/api/set-pieces", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Mirror Match",
        playerOneName: "Alpha",
        playerTwoName: "Bravo",
        mapId: starterMapId,
        unitPlacements: [{ side: "player1", classId: "archer", x: 2, y: 2 }],
      }),
    });
    expect(createResponse.status).toBe(201);

    const listResponse = await apiApp.request("/api/set-pieces");
    expect(listResponse.status).toBe(200);

    const payload = (await listResponse.json()) as Array<{
      name: string;
      playerOneName: string;
      playerTwoName: string;
      mapId: number;
      unitCount: number;
    }>;

    expect(
      payload.some(
        item =>
          item.name === "Mirror Match" &&
          item.playerOneName === "Alpha" &&
          item.playerTwoName === "Bravo" &&
          item.mapId === starterMapId &&
          item.unitCount === 1
      )
    ).toBe(true);
  });

  test("GET /api/set-pieces/{setPieceId} loads saved data for resume", async () => {
    const starterMapId = getStarterMapId();
    const createResponse = await apiApp.request("/api/set-pieces", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Resume Fixture",
        playerOneName: "Alpha",
        playerTwoName: "Bravo",
        mapId: starterMapId,
        unitPlacements: [
          { side: "player1", classId: "knight", x: 1, y: 1 },
          { side: "player2", classId: "mage", x: 2, y: 2 },
        ],
      }),
    });

    expect(createResponse.status).toBe(201);
    const created = (await createResponse.json()) as { id: number };

    const detailResponse = await apiApp.request(`/api/set-pieces/${created.id}`);
    expect(detailResponse.status).toBe(200);

    const payload = (await detailResponse.json()) as {
      id: number;
      name: string;
      playerOneName: string;
      playerTwoName: string;
      mapId: number;
      mapSnapshot: { id: number; tiles: Array<{ x: number; y: number; tileType: string; elevation: number }> };
      unitPlacements: Array<{ side: "player1" | "player2"; classId: string; x: number; y: number }>;
    };
    expect(payload.id).toBe(created.id);
    expect(payload.name).toBe("Resume Fixture");
    expect(payload.mapId).toBe(starterMapId);
    expect(payload.unitPlacements).toEqual([
      { side: "player1", classId: "knight", x: 1, y: 1 },
      { side: "player2", classId: "mage", x: 2, y: 2 },
    ]);
    expect(payload.mapSnapshot.id).toBe(starterMapId);
    expect(payload.mapSnapshot.tiles.length).toBeGreaterThan(0);
  });

  test("POST /api/set-pieces rejects out-of-bounds unit placements", async () => {
    const starterMapId = getStarterMapId();
    const response = await apiApp.request("/api/set-pieces", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Invalid Placement",
        playerOneName: "Alpha",
        playerTwoName: "Bravo",
        mapId: starterMapId,
        unitPlacements: [{ side: "player1", classId: "knight", x: 99, y: 2 }],
      }),
    });

    expect(response.status).toBe(400);
    const payload = (await response.json()) as { message: string };
    expect(payload.message).toContain("outside map bounds");
  });

  test("GET /api/assets/tiles returns 404 for unsupported styles", async () => {
    const response = await apiApp.request("/api/assets/tiles/neon/grass");
    expect(response.status).toBe(404);
  });

  test("POST /api/battle-matches creates match and returns initial battle state", async () => {
    const starterMapId = getStarterMapId();
    const setPieceResponse = await apiApp.request("/api/set-pieces", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Battle Fixture",
        playerOneName: "Red",
        playerTwoName: "Blue",
        mapId: starterMapId,
        unitPlacements: [
          { side: "player1", classId: "knight", x: 0, y: 0 },
          { side: "player2", classId: "mage", x: 0, y: 2 },
        ],
      }),
    });
    expect(setPieceResponse.status).toBe(201);
    const setPiece = (await setPieceResponse.json()) as { id: number };

    const matchResponse = await apiApp.request("/api/battle-matches", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ setPieceId: setPiece.id }),
    });

    expect(matchResponse.status).toBe(201);
    const match = (await matchResponse.json()) as {
      id: number;
      revision: number;
      status: "in_progress";
      turn: { activeUnitId: number };
    };
    expect(match.revision).toBe(0);
    expect(match.status).toBe("in_progress");
    expect(match.turn.activeUnitId).toBe(1);
    expect(match.id).toBeGreaterThan(0);
  });

  test("POST /api/battle-matches/{matchId}/commands supports turn-based command flow", async () => {
    const starterMapId = getStarterMapId();
    const setPieceResponse = await apiApp.request("/api/set-pieces", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Battle Command Fixture",
        playerOneName: "Red",
        playerTwoName: "Blue",
        mapId: starterMapId,
        unitPlacements: [
          { side: "player1", classId: "knight", x: 0, y: 0 },
          { side: "player2", classId: "mage", x: 0, y: 2 },
        ],
      }),
    });
    const setPiece = (await setPieceResponse.json()) as { id: number };

    const matchResponse = await apiApp.request("/api/battle-matches", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ setPieceId: setPiece.id }),
    });
    const match = (await matchResponse.json()) as { id: number };

    const moveResponse = await apiApp.request(`/api/battle-matches/${match.id}/commands`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-player-side": "player1" },
      body: JSON.stringify({
        actorSide: "player1",
        clientActionId: "move-1",
        expectedRevision: 0,
        command: {
          type: "move",
          unitId: 1,
          path: [{ x: 0, y: 1 }],
        },
      }),
    });
    expect(moveResponse.status).toBe(200);
    const moveResult = (await moveResponse.json()) as { accepted: boolean; revision: number; events: unknown[] };
    expect(moveResult.accepted).toBe(true);
    expect(moveResult.revision).toBe(1);

    const duplicate = await apiApp.request(`/api/battle-matches/${match.id}/commands`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-player-side": "player1" },
      body: JSON.stringify({
        actorSide: "player1",
        clientActionId: "move-1",
        expectedRevision: 0,
        command: {
          type: "move",
          unitId: 1,
          path: [{ x: 0, y: 1 }],
        },
      }),
    });
    const duplicateResult = (await duplicate.json()) as { duplicate: boolean; accepted: boolean };
    expect(duplicate.status).toBe(200);
    expect(duplicateResult.duplicate).toBe(true);
    expect(duplicateResult.accepted).toBe(true);

    const wrongTurn = await apiApp.request(`/api/battle-matches/${match.id}/commands`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-player-side": "player2" },
      body: JSON.stringify({
        actorSide: "player2",
        clientActionId: "wrong-turn",
        expectedRevision: 1,
        command: {
          type: "wait",
          unitId: 1,
        },
      }),
    });
    expect(wrongTurn.status).toBe(200);
    const wrongTurnPayload = (await wrongTurn.json()) as { accepted: boolean; reason: string };
    expect(wrongTurnPayload.accepted).toBe(false);
    expect(wrongTurnPayload.reason).toBe("Not your turn");
  });

  test("POST /api/battle-matches/{matchId}/commands enforces authenticated player side header", async () => {
    const starterMapId = getStarterMapId();
    const setPieceResponse = await apiApp.request("/api/set-pieces", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Battle Header Auth Fixture",
        playerOneName: "Red",
        playerTwoName: "Blue",
        mapId: starterMapId,
        unitPlacements: [
          { side: "player1", classId: "knight", x: 0, y: 0 },
          { side: "player2", classId: "mage", x: 0, y: 2 },
        ],
      }),
    });
    const setPiece = (await setPieceResponse.json()) as { id: number };

    const matchResponse = await apiApp.request("/api/battle-matches", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ setPieceId: setPiece.id }),
    });
    const match = (await matchResponse.json()) as { id: number };

    const missingHeader = await apiApp.request(`/api/battle-matches/${match.id}/commands`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        actorSide: "player1",
        clientActionId: "header-missing",
        expectedRevision: 0,
        command: {
          type: "move",
          unitId: 1,
          path: [{ x: 0, y: 1 }],
        },
      }),
    });
    expect(missingHeader.status).toBe(401);

    const mismatchedHeader = await apiApp.request(`/api/battle-matches/${match.id}/commands`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-player-side": "player2" },
      body: JSON.stringify({
        actorSide: "player1",
        clientActionId: "header-mismatch",
        expectedRevision: 0,
        command: {
          type: "move",
          unitId: 1,
          path: [{ x: 0, y: 1 }],
        },
      }),
    });
    expect(mismatchedHeader.status).toBe(403);
  });

  test("POST /api/battle-matches/{matchId}/commands applies rate limiting", async () => {
    const starterMapId = getStarterMapId();
    const setPieceResponse = await apiApp.request("/api/set-pieces", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Battle Rate Limit Fixture",
        playerOneName: "Red",
        playerTwoName: "Blue",
        mapId: starterMapId,
        unitPlacements: [
          { side: "player1", classId: "knight", x: 0, y: 0 },
          { side: "player2", classId: "mage", x: 0, y: 2 },
        ],
      }),
    });
    const setPiece = (await setPieceResponse.json()) as { id: number };

    const matchResponse = await apiApp.request("/api/battle-matches", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ setPieceId: setPiece.id }),
    });
    const match = (await matchResponse.json()) as { id: number };

    let sawRateLimit = false;
    for (let index = 0; index < 35; index += 1) {
      const response = await apiApp.request(`/api/battle-matches/${match.id}/commands`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-player-side": "player1" },
        body: JSON.stringify({
          actorSide: "player1",
          clientActionId: `rate-limit-${index}`,
          expectedRevision: 0,
          command: {
            type: "wait",
            unitId: 1,
          },
        }),
      });

      if (response.status === 429) {
        sawRateLimit = true;
        break;
      }
    }

    expect(sawRateLimit).toBe(true);
  });

  test("GET /api/battle-matches/{matchId}/events supports catch-up", async () => {
    const starterMapId = getStarterMapId();
    const setPieceResponse = await apiApp.request("/api/set-pieces", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Battle Event Fixture",
        playerOneName: "Red",
        playerTwoName: "Blue",
        mapId: starterMapId,
        unitPlacements: [
          { side: "player1", classId: "knight", x: 0, y: 0 },
          { side: "player2", classId: "mage", x: 0, y: 2 },
        ],
      }),
    });
    const setPiece = (await setPieceResponse.json()) as { id: number };
    const matchResponse = await apiApp.request("/api/battle-matches", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ setPieceId: setPiece.id }),
    });
    const match = (await matchResponse.json()) as { id: number };

    await apiApp.request(`/api/battle-matches/${match.id}/commands`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-player-side": "player1" },
      body: JSON.stringify({
        actorSide: "player1",
        clientActionId: "move-only",
        expectedRevision: 0,
        command: {
          type: "move",
          unitId: 1,
          path: [{ x: 0, y: 1 }],
        },
      }),
    });

    const eventsResponse = await apiApp.request(`/api/battle-matches/${match.id}/events`);
    expect(eventsResponse.status).toBe(200);
    const events = (await eventsResponse.json()) as Array<{ id: number; topic: string }>;
    expect(events.length).toBeGreaterThan(0);

    const catchupResponse = await apiApp.request(`/api/battle-matches/${match.id}/events?afterEventId=${events[0]?.id ?? 0}`);
    expect(catchupResponse.status).toBe(200);
    const catchup = (await catchupResponse.json()) as Array<{ id: number }>;
    expect(catchup.every(item => item.id > (events[0]?.id ?? 0))).toBe(true);
  });
});

describe("detectImageContentType", () => {
  test("detects jpeg magic bytes", async () => {
    const jpegHeader = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
    const type = await detectImageContentType(new Blob([jpegHeader]), "image/png");
    expect(type).toBe("image/jpeg");
  });

  test("detects png magic bytes", async () => {
    const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const type = await detectImageContentType(new Blob([pngHeader]), "image/jpeg");
    expect(type).toBe("image/png");
  });

  test("returns fallback for unknown data", async () => {
    const unknown = new Uint8Array([1, 2, 3, 4, 5, 6]);
    const type = await detectImageContentType(new Blob([unknown]), "application/octet-stream");
    expect(type).toBe("application/octet-stream");
  });
});
