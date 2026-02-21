import type {
  BattleCommandEnvelope,
  BattleCommandResult,
  BattleMatchEvent,
  ClassDefinition,
  GameEventEnvelope,
  MapSummary,
  MapTile,
  MatchSetPiece,
  SetPieceUnitPlacement,
  SetPieceSummary,
  TacticalBattle,
  TacticalMap,
} from "../shared/game-types";

const requestJson = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, {
    ...init,
    headers,
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({ message: response.statusText }));
    const message = typeof payload?.message === "string" ? payload.message : response.statusText;
    throw new Error(message || "Request failed");
  }

  return (await response.json()) as T;
};

export const gameApi = {
  listMaps() {
    return requestJson<MapSummary[]>("/api/maps");
  },

  getMap(mapId: number) {
    return requestJson<TacticalMap>(`/api/maps/${mapId}`);
  },

  createMap(payload: {
    name: string;
    width: number;
    height: number;
    defaultTileType: MapTile["tileType"];
    defaultElevation: number;
  }) {
    return requestJson<TacticalMap>("/api/maps", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateTiles(mapId: number, tiles: MapTile[]) {
    return requestJson<{ success: true }>(`/api/maps/${mapId}/tiles`, {
      method: "PUT",
      body: JSON.stringify({ tiles }),
    });
  },

  listClasses() {
    return requestJson<ClassDefinition[]>("/api/classes");
  },

  listSetPieces() {
    return requestJson<SetPieceSummary[]>("/api/set-pieces");
  },

  createSetPiece(payload: {
    name: string;
    playerOneName: string;
    playerTwoName: string;
    mapId: number;
    unitPlacements: SetPieceUnitPlacement[];
  }) {
    return requestJson<MatchSetPiece>("/api/set-pieces", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getSetPiece(setPieceId: number) {
    return requestJson<MatchSetPiece>(`/api/set-pieces/${setPieceId}`);
  },

  updateSetPiece(
    setPieceId: number,
    payload: {
      name: string;
      playerOneName: string;
      playerTwoName: string;
      mapId: number;
      unitPlacements: SetPieceUnitPlacement[];
    }
  ) {
    return requestJson<MatchSetPiece>(`/api/set-pieces/${setPieceId}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  emitEvent(payload: { topic: string; source: string; payload: Record<string, unknown> }) {
    return requestJson<GameEventEnvelope>("/api/events", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};

export const battleApi = {
  createBattleMatch(setPieceId: number) {
    return requestJson<TacticalBattle>("/api/battle-matches", {
      method: "POST",
      body: JSON.stringify({ setPieceId }),
    });
  },

  getBattleMatch(matchId: number) {
    return requestJson<TacticalBattle>(`/api/battle-matches/${matchId}`);
  },

  submitBattleCommand(matchId: number, payload: BattleCommandEnvelope) {
    return requestJson<BattleCommandResult>(`/api/battle-matches/${matchId}/commands`, {
      method: "POST",
      headers: {
        "x-player-side": payload.actorSide,
      },
      body: JSON.stringify(payload),
    });
  },

  listBattleEvents(matchId: number, afterEventId = 0) {
    return requestJson<BattleMatchEvent[]>(`/api/battle-matches/${matchId}/events?afterEventId=${afterEventId}`);
  },
};
