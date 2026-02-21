import { serve } from "bun";
import index from "./index.html";
import { apiApp } from "./server/api";
import { getBattleMatch, listBattleEvents } from "./server/db";
import { eventBus, type SocketData } from "./server/events";
import type { PlayerSide } from "./shared/game-types";

const parsePlayerSide = (value: unknown): PlayerSide | null => {
  if (value === "player1" || value === "player2") {
    return value;
  }

  return null;
};

const parseNonNegativeInt = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number.parseInt(value, 10);
    if (Number.isInteger(parsed) && parsed >= 0) {
      return parsed;
    }
  }

  return null;
};

const server = serve<SocketData>({
  routes: {
    "/api/*": (req: Request) => apiApp.fetch(req),

    "/ws": (req: Request, server: Bun.Server<SocketData>) => {
      const url = new URL(req.url);
      const providedPlayerId = url.searchParams.get("playerId")?.trim();
      const playerId = providedPlayerId && providedPlayerId.length > 0 ? providedPlayerId : `player-${crypto.randomUUID()}`;

      if (server.upgrade(req, { data: { playerId, subscribedMatchId: null, playerSide: null } })) {
        return;
      }

      return new Response("WebSocket upgrade failed", { status: 400 });
    },

    "/*": index,
  },

  websocket: {
    open(ws) {
      eventBus.register(ws);
      eventBus.publish(
        "system.connected",
        {
          playerId: ws.data.playerId,
          onlinePlayers: eventBus.getOnlineCount(),
        },
        "ws"
      );
    },

    message(ws, message) {
      if (typeof message !== "string") {
        return;
      }

      if (message.length > 20_000) {
        eventBus.sendToClient(ws, "system.error", { message: "Payload too large" }, "ws");
        return;
      }

      try {
        const parsed = JSON.parse(message) as {
          type?: string;
          topic?: string;
          payload?: Record<string, unknown>;
          matchId?: unknown;
          playerSide?: unknown;
          lastSeenEventId?: unknown;
        };

        if (parsed.type === "battle.subscribe") {
          const matchId = parseNonNegativeInt(parsed.matchId);
          const playerSide = parsePlayerSide(parsed.playerSide);
          const lastSeenEventId = parseNonNegativeInt(parsed.lastSeenEventId) ?? 0;

          if (!matchId || !playerSide) {
            eventBus.sendToClient(ws, "system.error", { message: "Invalid battle subscription payload" }, "ws");
            return;
          }

          const match = getBattleMatch(matchId);
          if (!match) {
            eventBus.sendToClient(ws, "system.error", { message: "Match not found" }, "ws");
            return;
          }

          eventBus.subscribeMatch(ws, matchId);
          ws.data.playerSide = playerSide;

          eventBus.sendToClient(ws, "battle.subscribed", { matchId, playerSide, revision: match.revision }, "ws");

          const catchup = listBattleEvents(matchId, lastSeenEventId);
          for (const event of catchup) {
            eventBus.sendToClient(ws, `battle.room.${event.topic}`, { matchId, event }, "ws");
          }

          eventBus.publishToMatch(
            matchId,
            "battle.presence.joined",
            { matchId, playerId: ws.data.playerId, playerSide, onlinePlayers: eventBus.getOnlineCount() },
            "ws"
          );
          return;
        }

        if (parsed.type === "battle.unsubscribe") {
          const previousMatchId = ws.data.subscribedMatchId;
          if (previousMatchId !== null) {
            eventBus.publishToMatch(
              previousMatchId,
              "battle.presence.left",
              { matchId: previousMatchId, playerId: ws.data.playerId, playerSide: ws.data.playerSide },
              "ws"
            );
          }

          eventBus.unsubscribeMatch(ws);
          eventBus.sendToClient(ws, "battle.unsubscribed", { matchId: previousMatchId }, "ws");
          return;
        }

        if (!parsed.topic) {
          return;
        }

        eventBus.publish(parsed.topic, parsed.payload ?? {}, ws.data.playerId);
      } catch (error) {
        void error;
        eventBus.sendToClient(ws, "system.error", { message: "Invalid JSON payload" }, "ws");
      }
    },

    close(ws) {
      const previousMatchId = ws.data.subscribedMatchId;
      if (previousMatchId !== null) {
        eventBus.publishToMatch(
          previousMatchId,
          "battle.presence.disconnected",
          { matchId: previousMatchId, playerId: ws.data.playerId, playerSide: ws.data.playerSide },
          "ws"
        );
      }

      eventBus.unregister(ws);
      eventBus.publish(
        "system.disconnected",
        {
          playerId: ws.data.playerId,
          onlinePlayers: eventBus.getOnlineCount(),
        },
        "ws"
      );
    },
  },

  development: process.env.NODE_ENV !== "production" && {
    hmr: true,
    console: true,
  },
});

console.log(`Tactical RPG server running at ${server.url}`);
