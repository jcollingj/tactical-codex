import type { GameEventEnvelope, PlayerSide } from "../shared/game-types";
import type { ServerWebSocket } from "bun";

interface SocketData {
  playerId: string;
  subscribedMatchId: number | null;
  playerSide: PlayerSide | null;
}

class EventBus {
  private clients = new Set<ServerWebSocket<SocketData>>();
  private rooms = new Map<number, Set<ServerWebSocket<SocketData>>>();
  private sequence = 0;

  private createEnvelope<TPayload>(topic: string, payload: TPayload, source: string): GameEventEnvelope<TPayload> {
    return {
      id: `${Date.now()}-${this.sequence++}`,
      topic,
      source,
      occurredAt: new Date().toISOString(),
      payload,
    };
  }

  register(ws: ServerWebSocket<SocketData>) {
    this.clients.add(ws);
  }

  unregister(ws: ServerWebSocket<SocketData>) {
    this.unsubscribeMatch(ws);
    this.clients.delete(ws);
  }

  subscribeMatch(ws: ServerWebSocket<SocketData>, matchId: number) {
    this.unsubscribeMatch(ws);
    let room = this.rooms.get(matchId);
    if (!room) {
      room = new Set<ServerWebSocket<SocketData>>();
      this.rooms.set(matchId, room);
    }

    room.add(ws);
    ws.data.subscribedMatchId = matchId;
  }

  unsubscribeMatch(ws: ServerWebSocket<SocketData>) {
    const previousMatchId = ws.data.subscribedMatchId;
    if (previousMatchId === null) {
      return;
    }

    const room = this.rooms.get(previousMatchId);
    if (room) {
      room.delete(ws);
      if (room.size === 0) {
        this.rooms.delete(previousMatchId);
      }
    }

    ws.data.subscribedMatchId = null;
    ws.data.playerSide = null;
  }

  sendToClient<TPayload>(ws: ServerWebSocket<SocketData>, topic: string, payload: TPayload, source = "server") {
    const event = this.createEnvelope(topic, payload, source);
    ws.send(JSON.stringify(event));
    return event;
  }

  publish<TPayload>(topic: string, payload: TPayload, source = "server"): GameEventEnvelope<TPayload> {
    const event = this.createEnvelope(topic, payload, source);
    const wireMessage = JSON.stringify(event);
    for (const client of this.clients) {
      client.send(wireMessage);
    }

    return event;
  }

  publishToMatch<TPayload>(matchId: number, topic: string, payload: TPayload, source = "server") {
    const event = this.createEnvelope(topic, payload, source);
    const wireMessage = JSON.stringify(event);
    const room = this.rooms.get(matchId);
    if (!room) {
      return event;
    }

    for (const client of room) {
      client.send(wireMessage);
    }

    return event;
  }

  getOnlineCount() {
    return this.clients.size;
  }
}

export type { SocketData };
export const eventBus = new EventBus();
