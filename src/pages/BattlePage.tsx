import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { MapCanvas } from "@/components/game/MapCanvas";
import {
  computeMovementSearch,
  listWeaponTargetsInRange,
  positionKey,
  reconstructMovementPath,
} from "@/lib/battle-navigation";
import { battleApi, gameApi } from "@/lib/game-api";
import type {
  BattleGridPosition,
  BattleMatchEvent,
  BattleUnit,
  ClassDefinition,
  PlayerSide,
  SetPieceUnitPlacement,
  TacticalBattle,
} from "@/shared/game-types";
import { TurnIndicator } from "@/components/battle/TurnIndicator";
import { ActiveUnitStats } from "@/components/battle/ActiveUnitStats";
import { ActionBar, type ActionBarAction } from "@/components/battle/ActionBar";
import { EventFeed } from "@/components/battle/EventFeed";
import { AttackTargetCard } from "@/components/battle/AttackTargetCard";
import { ModeIndicator } from "@/components/battle/ModeIndicator";
import "@/styles/battle-hud.css";

const getLocalSideFromQuery = (value: string | null): PlayerSide | null => {
  if (!value) {
    return null;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === "1" || normalized === "player1") {
    return "player1";
  }

  if (normalized === "2" || normalized === "player2") {
    return "player2";
  }

  return null;
};

const getActiveUnit = (match: TacticalBattle | null): BattleUnit | null => {
  if (!match) {
    return null;
  }

  return match.units.find(unit => unit.id === match.turn.activeUnitId) ?? null;
};

const makeClientActionId = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 100000)}`;

type KeyboardMode = "idle" | "move-select" | "attack-select" | "attack-confirm";
interface DamagePopup {
  id: string;
  x: number;
  y: number;
  amount: number;
}

export function BattlePage() {
  const params = useParams<{ matchId: string }>();
  const [searchParams] = useSearchParams();
  const matchId = Number.parseInt(params.matchId ?? "", 10);

  const [match, setMatch] = useState<TacticalBattle | null>(null);
  const [classes, setClasses] = useState<ClassDefinition[]>([]);
  const [events, setEvents] = useState<BattleMatchEvent[]>([]);
  const [selectedTile, setSelectedTile] = useState<BattleGridPosition | null>(null);
  const [selectedEnemyUnitId, setSelectedEnemyUnitId] = useState<number | null>(null);
  const [selectorCursor, setSelectorCursor] = useState<BattleGridPosition | null>(null);
  const [keyboardMode, setKeyboardMode] = useState<KeyboardMode>("idle");
  const [pendingAttackUnitId, setPendingAttackUnitId] = useState<number | null>(null);
  const [attackMenuIndex, setAttackMenuIndex] = useState(0);
  const [damagePopups, setDamagePopups] = useState<DamagePopup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [, setSocketStatus] = useState<"connecting" | "open" | "closed">("closed");

  const localSide = useMemo(() => getLocalSideFromQuery(searchParams.get("player")), [searchParams]);
  const lastEventIdRef = useRef(0);
  const wsRef = useRef<WebSocket | null>(null);
  const commandInFlightRef = useRef(false);
  const previousUnitsRef = useRef<Map<number, BattleUnit>>(new Map());

  const appendEvents = (incoming: BattleMatchEvent[]) => {
    if (incoming.length === 0) {
      return;
    }

    setEvents(previous => {
      const seen = new Set(previous.map(event => event.id));
      const uniqueIncoming = incoming.filter(event => !seen.has(event.id));
      if (uniqueIncoming.length === 0) {
        return previous;
      }

      return [...previous, ...uniqueIncoming];
    });

    const latest = incoming[incoming.length - 1];
    if (latest && latest.id > lastEventIdRef.current) {
      lastEventIdRef.current = latest.id;
    }
  };

  const loadBattleState = async () => {
    if (!Number.isFinite(matchId) || matchId <= 0) {
      setErrorMessage("Invalid match id");
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const [nextMatch, classList] = await Promise.all([battleApi.getBattleMatch(matchId), gameApi.listClasses()]);
      setMatch(nextMatch);
      setClasses(classList);
      setErrorMessage(null);

      const initialEvents = await battleApi.listBattleEvents(matchId, 0);
      setEvents(initialEvents);
      const latestEventId = initialEvents.at(-1)?.id ?? 0;
      lastEventIdRef.current = latestEventId;
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to load battle");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadBattleState();
  }, [matchId]);

  useEffect(() => {
    if (!Number.isFinite(matchId) || matchId <= 0 || !localSide) {
      setSocketStatus("closed");
      return;
    }

    setSocketStatus("connecting");
    const wsUrl = `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}/ws?playerId=${encodeURIComponent(`local-${localSide}`)}`;
    const socket = new WebSocket(wsUrl);
    wsRef.current = socket;

    socket.onopen = () => {
      setSocketStatus("open");
      socket.send(
        JSON.stringify({
          type: "battle.subscribe",
          matchId,
          playerSide: localSide,
          lastSeenEventId: lastEventIdRef.current,
        })
      );
    };

    socket.onclose = () => {
      setSocketStatus("closed");
      if (wsRef.current === socket) {
        wsRef.current = null;
      }
    };

    socket.onerror = () => {
      setSocketStatus("closed");
    };

    socket.onmessage = event => {
      if (typeof event.data !== "string") {
        return;
      }

      try {
        const payload = JSON.parse(event.data) as {
          topic?: string;
          payload?: {
            event?: BattleMatchEvent;
            message?: string;
          };
        };

        if (payload.topic === "system.error" && payload.payload?.message) {
          setErrorMessage(payload.payload.message);
          return;
        }

        if (payload.topic?.startsWith("battle.room.") && payload.payload?.event) {
          appendEvents([payload.payload.event]);
          void battleApi.getBattleMatch(matchId).then(nextMatch => setMatch(nextMatch));
          return;
        }

        if (
          payload.topic === "battle.subscribed" ||
          payload.topic === "battle.presence.joined" ||
          payload.topic === "battle.presence.left" ||
          payload.topic === "battle.presence.disconnected"
        ) {
          void battleApi.getBattleMatch(matchId).then(nextMatch => setMatch(nextMatch));
        }
      } catch {
        // Ignore malformed socket payloads from non-battle topics.
      }
    };

    return () => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: "battle.unsubscribe" }));
      }
      socket.close();
    };
  }, [localSide, matchId]);

  useEffect(() => {
    if (!Number.isFinite(matchId) || matchId <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      void battleApi
        .listBattleEvents(matchId, lastEventIdRef.current)
        .then(nextEvents => {
          appendEvents(nextEvents);
          if (nextEvents.length > 0) {
            return battleApi.getBattleMatch(matchId).then(nextMatch => {
              setMatch(nextMatch);
            });
          }
        })
        .catch(() => {
          // Ignore intermittent polling errors.
        });

      void battleApi
        .getBattleMatch(matchId)
        .then(nextMatch => {
            setMatch(nextMatch);
        })
        .catch(() => {
          // Ignore intermittent polling errors.
        });
    }, 2000);

    return () => {
      window.clearInterval(timer);
    };
  }, [matchId]);

  const activeUnit = getActiveUnit(match);
  const canAct = Boolean(localSide && activeUnit && activeUnit.side === localSide && match?.status === "in_progress" && !isSubmitting);
  useEffect(() => {
    if (!activeUnit) {
      setSelectorCursor(null);
      setKeyboardMode("idle");
      setPendingAttackUnitId(null);
      return;
    }
    setSelectorCursor(previous => previous ?? { x: activeUnit.x, y: activeUnit.y });
  }, [activeUnit?.id, activeUnit?.x, activeUnit?.y]);

  const movementSearch = useMemo(() => {
    if (!match || !activeUnit) {
      return null;
    }
    return computeMovementSearch(match, activeUnit);
  }, [activeUnit, match]);

  const moveRangeTiles = useMemo(() => {
    if (!movementSearch) {
      return [];
    }
    return Array.from(movementSearch.costByKey.keys()).map(key => {
      const [xPart, yPart] = key.split(":");
      return { x: Number.parseInt(xPart ?? "0", 10), y: Number.parseInt(yPart ?? "0", 10) };
    });
  }, [movementSearch]);

  const weaponTargets = useMemo(() => {
    if (!match || !activeUnit) {
      return [];
    }
    return listWeaponTargetsInRange(match, activeUnit);
  }, [activeUnit, match]);
  useEffect(() => {
    if (weaponTargets.length === 0) {
      setAttackMenuIndex(0);
      return;
    }
    setAttackMenuIndex(previous => Math.max(0, Math.min(previous, weaponTargets.length - 1)));
  }, [weaponTargets]);

  const weaponRangeTiles = useMemo(() => {
    return weaponTargets.map(unit => ({ x: unit.x, y: unit.y }));
  }, [weaponTargets]);

  const activeClass = useMemo(() => {
    if (!activeUnit) {
      return null;
    }

    return classes.find(role => role.id === activeUnit.classId) ?? null;
  }, [activeUnit, classes]);

  const battlePlacements = useMemo<SetPieceUnitPlacement[]>(() => {
    if (!match) {
      return [];
    }

    return match.units
      .filter(unit => unit.alive)
      .map(unit => ({
        unitId: unit.id,
        side: unit.side,
        classId: unit.classId,
        x: unit.x,
        y: unit.y,
        hp: unit.hp,
        maxHp: unit.maxHp,
      }));
  }, [match]);

  useEffect(() => {
    if (!match) {
      return;
    }
    const previousById = previousUnitsRef.current;
    const nextById = new Map<number, BattleUnit>();
    const nextPopups: DamagePopup[] = [];
    for (const unit of match.units) {
      const previous = previousById.get(unit.id);
      if (previous && unit.hp < previous.hp) {
        nextPopups.push({
          id: `dmg-${unit.id}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          x: unit.x,
          y: unit.y,
          amount: previous.hp - unit.hp,
        });
      }
      nextById.set(unit.id, unit);
    }
    previousUnitsRef.current = nextById;
    if (nextPopups.length > 0) {
      setDamagePopups(existing => [...existing, ...nextPopups]);
      for (const popup of nextPopups) {
        window.setTimeout(() => {
          setDamagePopups(existing => existing.filter(entry => entry.id !== popup.id));
        }, 900);
      }
    }
  }, [match]);

  const selectedPlacementIndex = useMemo(() => {
    if (!selectedEnemyUnitId || !match) {
      return null;
    }

    const target = match.units.find(unit => unit.id === selectedEnemyUnitId && unit.alive);
    if (!target) {
      return null;
    }

    return battlePlacements.findIndex(
      placement =>
        placement.side === target.side &&
        placement.classId === target.classId &&
        placement.x === target.x &&
        placement.y === target.y
    );
  }, [battlePlacements, match, selectedEnemyUnitId]);

  const submitMove = async (targetTile?: BattleGridPosition) => {
    const tile = targetTile ?? selectedTile;
    if (!match || !activeUnit || !tile || !canAct || !movementSearch) {
      return;
    }
    if (commandInFlightRef.current) {
      return;
    }

    const path = reconstructMovementPath({ x: activeUnit.x, y: activeUnit.y }, tile, movementSearch.previousByKey);
    if (!path || path.length === 0) {
      setErrorMessage("Selected tile is not a legal movement destination");
      return;
    }

    commandInFlightRef.current = true;
    setIsSubmitting(true);
    try {
      const result = await battleApi.submitBattleCommand(match.id, {
        actorSide: localSide as PlayerSide,
        clientActionId: makeClientActionId("move"),
        expectedRevision: match.revision,
        command: {
          type: "move",
          unitId: activeUnit.id,
          path,
        },
      });

      setMatch(result.match);
      appendEvents(result.events.map((event, index) => ({
        id: lastEventIdRef.current + index + 1,
        topic: event.topic,
        revision: result.revision,
        payload: event.payload,
      })));

      if (!result.accepted) {
        setErrorMessage(result.reason ?? "Move rejected");
        const refreshed = await battleApi.getBattleMatch(match.id);
        setMatch(refreshed);
      } else {
        setErrorMessage(null);
        setKeyboardMode("attack-select");
        setSelectorCursor({ x: tile.x, y: tile.y });
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Move failed");
    } finally {
      commandInFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  const submitWait = async () => {
    if (!match || !activeUnit || !canAct) {
      return;
    }
    if (commandInFlightRef.current) {
      return;
    }

    commandInFlightRef.current = true;
    setIsSubmitting(true);
    try {
      const result = await battleApi.submitBattleCommand(match.id, {
        actorSide: localSide as PlayerSide,
        clientActionId: makeClientActionId("wait"),
        expectedRevision: match.revision,
        command: {
          type: "wait",
          unitId: activeUnit.id,
        },
      });

      setMatch(result.match);
      if (!result.accepted) {
        setErrorMessage(result.reason ?? "Wait rejected");
      } else {
        setErrorMessage(null);
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Wait failed");
    } finally {
      commandInFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  const submitWeaponAttack = async (targetUnitId?: number) => {
    const resolvedTargetUnitId = targetUnitId ?? selectedEnemyUnitId;
    if (!match || !activeUnit || !canAct || !resolvedTargetUnitId) {
      return;
    }
    if (commandInFlightRef.current) {
      return;
    }

    commandInFlightRef.current = true;
    setIsSubmitting(true);
    try {
      const result = await battleApi.submitBattleCommand(match.id, {
        actorSide: localSide as PlayerSide,
        clientActionId: makeClientActionId("weapon"),
        expectedRevision: match.revision,
        command: {
          type: "useAction",
          unitId: activeUnit.id,
          action: {
            actionKind: "weapon",
            weaponId: activeUnit.weaponId,
            targetUnitId: resolvedTargetUnitId,
          },
        },
      });

      setMatch(result.match);
      if (!result.accepted) {
        setErrorMessage(result.reason ?? "Attack rejected");
      } else {
        setErrorMessage(null);
        setKeyboardMode("idle");
        setPendingAttackUnitId(null);
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Attack failed");
    } finally {
      commandInFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    const handleKeydown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "SELECT" || target.tagName === "TEXTAREA")) {
        return;
      }
      if (!match || !activeUnit || !canAct) {
        return;
      }

      if (!selectorCursor) {
        setSelectorCursor({ x: activeUnit.x, y: activeUnit.y });
        return;
      }

      if (event.key.toLowerCase() === "m") {
        event.preventDefault();
        setKeyboardMode("move-select");
        setPendingAttackUnitId(null);
        return;
      }

      if (event.key.toLowerCase() === "a") {
        event.preventDefault();
        setKeyboardMode("attack-select");
        setPendingAttackUnitId(null);
        if (weaponTargets.length > 0) {
          setAttackMenuIndex(0);
          setSelectorCursor({ x: weaponTargets[0]!.x, y: weaponTargets[0]!.y });
        }
        return;
      }

      if (event.key.toLowerCase() === "w") {
        event.preventDefault();
        void submitWait();
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        setKeyboardMode("idle");
        setPendingAttackUnitId(null);
        return;
      }

      if (keyboardMode === "attack-select" && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
        event.preventDefault();
        if (weaponTargets.length === 0) {
          return;
        }
        setAttackMenuIndex(previous => {
          const delta = event.key === "ArrowDown" ? 1 : -1;
          const next = (previous + delta + weaponTargets.length) % weaponTargets.length;
          const target = weaponTargets[next];
          if (target) {
            setSelectorCursor({ x: target.x, y: target.y });
          }
          return next;
        });
        return;
      }

      if (event.key === "ArrowUp" || event.key === "ArrowDown" || event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        setSelectorCursor(previous => {
          const origin = previous ?? { x: activeUnit.x, y: activeUnit.y };
          let nextX = origin.x;
          let nextY = origin.y;
          if (event.key === "ArrowUp") nextY -= 1;
          if (event.key === "ArrowDown") nextY += 1;
          if (event.key === "ArrowLeft") nextX -= 1;
          if (event.key === "ArrowRight") nextX += 1;
          nextX = Math.max(0, Math.min(match.mapSnapshot.width - 1, nextX));
          nextY = Math.max(0, Math.min(match.mapSnapshot.height - 1, nextY));
          return { x: nextX, y: nextY };
        });
        return;
      }

      if (event.key !== "Enter") {
        return;
      }

      event.preventDefault();
      if (keyboardMode === "move-select") {
        const key = positionKey(selectorCursor.x, selectorCursor.y);
        if (!movementSearch?.costByKey.has(key) || key === positionKey(activeUnit.x, activeUnit.y)) {
          setErrorMessage("Move cursor to a highlighted movement tile");
          return;
        }
        void submitMove(selectorCursor);
        return;
      }

      if (keyboardMode === "attack-select") {
        const menuTarget = weaponTargets[attackMenuIndex];
        const target = menuTarget ?? weaponTargets.find(unit => unit.x === selectorCursor.x && unit.y === selectorCursor.y);
        if (!target) {
          setErrorMessage("Move cursor to a highlighted attack target");
          return;
        }
        setPendingAttackUnitId(target.id);
        setSelectedEnemyUnitId(target.id);
        setKeyboardMode("attack-confirm");
        setErrorMessage(`Confirm attack on unit #${target.id} (Enter) or cancel (Esc)`);
        return;
      }

      if (keyboardMode === "attack-confirm" && pendingAttackUnitId) {
        void submitWeaponAttack(pendingAttackUnitId);
      }
    };

    window.addEventListener("keydown", handleKeydown);
    return () => window.removeEventListener("keydown", handleKeydown);
  }, [
    activeUnit,
    canAct,
    keyboardMode,
    match,
    attackMenuIndex,
    pendingAttackUnitId,
    selectorCursor,
    submitMove,
    submitWait,
    submitWeaponAttack,
    weaponTargets,
    movementSearch,
  ]);

  const actionBarActions = useMemo<ActionBarAction[]>(() => {
    return [
      {
        label: "Move",
        shortcut: "M",
        enabled: canAct && (match?.turn.movePointsRemaining ?? 0) > 0,
        active: keyboardMode === "move-select",
      },
      {
        label: "Attack",
        shortcut: "A",
        enabled: canAct && Boolean(match?.turn.actionAvailable) && weaponTargets.length > 0,
        active: keyboardMode === "attack-select" || keyboardMode === "attack-confirm",
      },
      {
        label: "Ability",
        shortcut: "B",
        enabled: false,
        active: false,
      },
      {
        label: "Wait",
        shortcut: "W",
        enabled: canAct,
        active: false,
      },
    ];
  }, [canAct, keyboardMode, match, weaponTargets]);

  const currentAttackTarget = useMemo(() => {
    if (keyboardMode !== "attack-select" && keyboardMode !== "attack-confirm") {
      return null;
    }
    const targetId = pendingAttackUnitId ?? weaponTargets[attackMenuIndex]?.id;
    if (!targetId || !match) {
      return null;
    }
    return match.units.find(unit => unit.id === targetId && unit.alive) ?? null;
  }, [attackMenuIndex, keyboardMode, match, pendingAttackUnitId, weaponTargets]);

  const handleActionBarClick = (shortcut: string) => {
    if (!canAct) {
      return;
    }
    switch (shortcut) {
      case "M":
        setKeyboardMode("move-select");
        setPendingAttackUnitId(null);
        break;
      case "A":
        setKeyboardMode("attack-select");
        setPendingAttackUnitId(null);
        if (weaponTargets.length > 0) {
          setAttackMenuIndex(0);
          setSelectorCursor({ x: weaponTargets[0]!.x, y: weaponTargets[0]!.y });
        }
        break;
      case "W":
        void submitWait();
        break;
    }
  };

  if (isLoading) {
    return <main className="flex h-screen items-center justify-center bg-slate-950 text-slate-100">Loading battle...</main>;
  }

  if (!match) {
    return <main className="flex h-screen items-center justify-center bg-slate-950 text-rose-300">{errorMessage ?? "Battle not found"}</main>;
  }

  const activeSide = activeUnit?.side ?? null;
  const activeSideLabel = activeSide === "player1" ? "Player 1" : activeSide === "player2" ? "Player 2" : "None";
  const isLocalTurn = Boolean(localSide && activeSide && localSide === activeSide && match.status === "in_progress");
  const activeClassName = activeClass?.name ?? "";

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-slate-950">
      {/* Full-screen map */}
      <div className="absolute inset-0">
        <MapCanvas
          width={match.mapSnapshot.width}
          height={match.mapSnapshot.height}
          tiles={match.mapSnapshot.tiles}
          unitPlacements={battlePlacements}
          tileArtStyle="pixel"
          cursor={selectorCursor ?? (activeUnit ? { x: activeUnit.x, y: activeUnit.y } : null)}
          moveHighlightTiles={keyboardMode === "move-select" ? moveRangeTiles : []}
          attackHighlightTiles={keyboardMode === "attack-select" || keyboardMode === "attack-confirm" ? weaponRangeTiles : []}
          damagePopups={damagePopups}
          selectedSetPieceUnitIndex={selectedPlacementIndex}
          onTileAction={(x, y) => {
            setSelectedTile({ x, y });
            setSelectorCursor({ x, y });
          }}
        />
      </div>

      {/* HUD overlay layer — pointer-events-none so clicks pass through to canvas */}
      <div className="pointer-events-none absolute inset-0 z-10">
        <TurnIndicator
          round={match.turn.round}
          activeSide={activeSide}
          activeSideLabel={activeSideLabel}
          activeClassName={activeClassName}
          isLocalTurn={isLocalTurn}
        />

        <ModeIndicator mode={keyboardMode} errorMessage={errorMessage} />

        {activeUnit ? (
          <ActiveUnitStats
            hp={activeUnit.hp}
            maxHp={activeUnit.maxHp}
            actionAvailable={match.turn.actionAvailable}
            movePointsRemaining={match.turn.movePointsRemaining}
          />
        ) : null}

        <EventFeed events={events} />

        {canAct ? (
          <ActionBar actions={actionBarActions} onAction={handleActionBarClick} />
        ) : null}

        {currentAttackTarget && (keyboardMode === "attack-select" || keyboardMode === "attack-confirm") ? (
          <AttackTargetCard
            mode={keyboardMode as "attack-select" | "attack-confirm"}
            targetClassId={currentAttackTarget.classId}
            targetHp={currentAttackTarget.hp}
            targetMaxHp={currentAttackTarget.maxHp}
            targetX={currentAttackTarget.x}
            targetY={currentAttackTarget.y}
          />
        ) : null}

        {match.status === "completed" && match.result ? (
          <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-black/60">
            <div className="rounded-lg border border-amber-400/60 bg-slate-950/90 px-8 py-6 text-center backdrop-blur-sm">
              <p className="font-pixel text-xs text-amber-400">BATTLE COMPLETE</p>
              <p className="font-pixel mt-3 text-lg text-slate-100">
                {match.result.winner === "player1" ? "Player 1" : "Player 2"} Wins
              </p>
              <p className="font-pixel mt-2 text-[8px] text-slate-400">
                {match.result.reason}
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}
