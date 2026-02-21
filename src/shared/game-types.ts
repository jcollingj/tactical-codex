export const TILE_TYPES = ["grass", "forest", "water", "mountain", "road"] as const;
export type TileType = (typeof TILE_TYPES)[number];

export interface MapTile {
  x: number;
  y: number;
  tileType: TileType;
  elevation: number;
}

export interface MapSummary {
  id: number;
  name: string;
  width: number;
  height: number;
  updatedAt: string;
}

export interface TacticalMap extends MapSummary {
  tiles: MapTile[];
}

export interface SetPieceSummary {
  id: number;
  name: string;
  playerOneName: string;
  playerTwoName: string;
  mapId: number;
  mapName: string;
  unitCount: number;
  createdAt: string;
}

export type PlayerSide = "player1" | "player2";

export interface SetPieceUnitPlacement {
  unitId?: number;
  side: PlayerSide;
  classId: string;
  x: number;
  y: number;
  hp?: number;
  maxHp?: number;
}

export interface MatchSetPiece extends SetPieceSummary {
  mapSnapshot: TacticalMap;
  unitPlacements: SetPieceUnitPlacement[];
}

export interface AbilityDefinition {
  id: string;
  name: string;
  description: string;
  rangeMin: number;
  rangeMax: number;
  apCost: number;
  targetType: "enemy" | "ally" | "self" | "tile";
}

export interface ClassDefinition {
  id: string;
  name: string;
  description: string;
  baseHp: number;
  baseAp: number;
  abilities: AbilityDefinition[];
}

export interface GameEventEnvelope<TPayload = unknown> {
  id: string;
  topic: string;
  source: string;
  occurredAt: string;
  payload: TPayload;
}

export interface BattleGridPosition {
  x: number;
  y: number;
}

export interface BattleUnit {
  id: number;
  side: PlayerSide;
  classId: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  ap: number;
  maxAp: number;
  alive: boolean;
  weaponId: string;
  movePointsRemaining: number;
  movePointsMax: number;
  inventory: { itemId: string; count: number }[];
}

export interface BattleTurnState {
  activeUnitId: number;
  initiative: number[];
  activeIndex: number;
  round: number;
  movePointsRemaining: number;
  actionAvailable: boolean;
}

export interface BattleResult {
  winner: PlayerSide;
  reason: "elimination";
  completedAt: string;
}

export interface TacticalBattle {
  id: number;
  setPieceId: number;
  status: "in_progress" | "completed";
  result?: BattleResult;
  revision: number;
  mapSnapshot: TacticalMap;
  turn: BattleTurnState;
  units: BattleUnit[];
}

export interface BattleMatchSummary {
  id: number;
  setPieceId: number;
  revision: number;
  status: TacticalBattle["status"];
  createdAt: string;
  updatedAt: string;
}

export type BattleCommandKind = "move" | "useAction" | "wait";

export interface BattleMoveCommand {
  type: "move";
  unitId: number;
  path: BattleGridPosition[];
}

export interface BattleActionPayload {
  actionKind: "weapon" | "ability" | "item";
}

export interface BattleWeaponAction extends BattleActionPayload {
  actionKind: "weapon";
  weaponId: string;
  targetUnitId: number;
}

export interface BattleAbilityAction extends BattleActionPayload {
  actionKind: "ability";
  abilityId: string;
  targetType: "enemy" | "ally" | "tile" | "self";
  targetUnitId?: number;
  targetTile?: BattleGridPosition;
}

export interface BattleItemAction extends BattleActionPayload {
  actionKind: "item";
  itemId: string;
  targetType: "unit" | "self";
  targetUnitId?: number;
}

export interface BattleUseActionCommand {
  type: "useAction";
  unitId: number;
  action: BattleWeaponAction | BattleAbilityAction | BattleItemAction;
}

export interface BattleWaitCommand {
  type: "wait";
  unitId: number;
}

export type BattleCommand = BattleMoveCommand | BattleUseActionCommand | BattleWaitCommand;

export interface BattleCommandEnvelope {
  actorSide: PlayerSide;
  clientActionId: string;
  expectedRevision: number;
  command: BattleCommand;
}

export interface BattleTurnEvent {
  topic: string;
  payload: Record<string, unknown>;
}

export interface BattleCommandResult {
  accepted: boolean;
  duplicate: boolean;
  revision: number;
  match: TacticalBattle;
  events: BattleTurnEvent[];
  reason?: string;
}

export interface BattleMatchEvent {
  id: number;
  topic: string;
  revision: number;
  payload: Record<string, unknown>;
}
