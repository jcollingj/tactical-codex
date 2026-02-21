import { Html, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  CanvasTexture,
  DoubleSide,
  NearestFilter,
  SRGBColorSpace,
  TextureLoader,
  type Group,
  type Mesh,
  type Texture,
} from "three";
import { TILE_TYPES, type MapTile, type SetPieceUnitPlacement, type TileType } from "../../shared/game-types";
import type { CursorPosition } from "../../lib/editor-hotkeys";

interface MapCanvasProps {
  width: number;
  height: number;
  tiles: MapTile[];
  unitPlacements: SetPieceUnitPlacement[];
  tileArtStyle: "flat" | "pixel" | "painted";
  cursor: CursorPosition | null;
  moveHighlightTiles?: CursorPosition[];
  attackHighlightTiles?: CursorPosition[];
  damagePopups?: Array<{ id: string; x: number; y: number; amount: number }>;
  selectedSetPieceUnitIndex: number | null;
  onTileAction: (x: number, y: number) => void;
}

const TILE_COLORS: Record<TileType, string> = {
  grass: "#72b35f",
  forest: "#315d35",
  water: "#3579bb",
  mountain: "#7e8087",
  road: "#b5915e",
};

const BASE_TILE_HEIGHT = 0.25;
const ELEVATION_STEP_HEIGHT = 0.55;
const UNIT_SIDE_COLORS: Record<SetPieceUnitPlacement["side"], string> = {
  player1: "#22d3ee",
  player2: "#fb7185",
};
const UNIT_SIDE_SHORT: Record<SetPieceUnitPlacement["side"], string> = {
  player1: "P1",
  player2: "P2",
};
type TileTextureMap = Partial<Record<TileType, Texture>>;

interface TileMeshProps {
  tile: MapTile;
  isCursor: boolean;
  isMoveHighlight: boolean;
  isAttackHighlight: boolean;
  texture?: Texture;
  onTileAction: (x: number, y: number) => void;
}

const TileMesh = memo(({ tile, isCursor, isMoveHighlight, isAttackHighlight, texture, onTileAction }: TileMeshProps) => {
  const paint = () => {
    onTileAction(tile.x, tile.y);
  };

  const columnHeight = BASE_TILE_HEIGHT + tile.elevation * ELEVATION_STEP_HEIGHT;

  const handlePointerEnter = (event: ThreeEvent<PointerEvent>) => {
    if ((event.nativeEvent.buttons & 1) === 1) {
      paint();
    }
  };

  return (
    <mesh
      position={[tile.x, columnHeight / 2, tile.y]}
      castShadow
      receiveShadow
      onPointerDown={event => {
        event.stopPropagation();
        paint();
      }}
      onPointerEnter={handlePointerEnter}
    >
      <boxGeometry args={[0.94, columnHeight, 0.94]} />
      <meshStandardMaterial
        color={texture ? "#ffffff" : TILE_COLORS[tile.tileType]}
        map={texture}
        metalness={0.05}
        roughness={0.85}
        emissive={isCursor ? "#f59e0b" : "#000000"}
        emissiveIntensity={isCursor ? 0.26 : isMoveHighlight || isAttackHighlight ? 0.12 : 0}
      />
      {isMoveHighlight ? (
        <mesh position={[0, columnHeight / 2 + 0.031, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.22, 0.34, 28]} />
          <meshBasicMaterial color="#22c55e" transparent opacity={0.9} toneMapped={false} />
        </mesh>
      ) : null}
      {isAttackHighlight ? (
        <mesh position={[0, columnHeight / 2 + 0.032, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.25, 0.37, 28]} />
          <meshBasicMaterial color="#ef4444" transparent opacity={0.95} toneMapped={false} />
        </mesh>
      ) : null}
      {isCursor ? (
        <mesh position={[0, columnHeight / 2 + 0.03, 0]}>
          <boxGeometry args={[1.02, columnHeight + 0.06, 1.02]} />
          <meshBasicMaterial color="#fbbf24" wireframe />
        </mesh>
      ) : null}
    </mesh>
  );
});

TileMesh.displayName = "TileMesh";

interface UnitMarkerProps {
  placement: SetPieceUnitPlacement;
  baseHeight: number;
  isCursor: boolean;
  isSelected: boolean;
  isStacked: boolean;
}

const buildUnitPlaceholderTexture = (classId: string, color: string): CanvasTexture | null => {
  if (typeof document === "undefined") {
    return null;
  }

  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }

  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = "rgba(2, 6, 23, 0.88)";
  ctx.beginPath();
  ctx.arc(64, 64, 50, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 64, 50, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = color;
  if (classId === "archer") {
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(58, 64, 22, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(44, 94);
    ctx.lineTo(94, 64);
    ctx.lineTo(44, 34);
    ctx.stroke();
    ctx.fillStyle = "rgba(2, 6, 23, 0.9)";
    ctx.beginPath();
    ctx.moveTo(90, 64);
    ctx.lineTo(100, 59);
    ctx.lineTo(100, 69);
    ctx.closePath();
    ctx.fill();
  } else if (classId === "mage") {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(64, 26);
    ctx.lineTo(72, 50);
    ctx.lineTo(98, 50);
    ctx.lineTo(78, 66);
    ctx.lineTo(86, 90);
    ctx.lineTo(64, 75);
    ctx.lineTo(42, 90);
    ctx.lineTo(50, 66);
    ctx.lineTo(30, 50);
    ctx.lineTo(56, 50);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(2, 6, 23, 0.9)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(64, 64, 18, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(64, 24);
    ctx.lineTo(94, 40);
    ctx.lineTo(88, 86);
    ctx.lineTo(64, 102);
    ctx.lineTo(40, 86);
    ctx.lineTo(34, 40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(2, 6, 23, 0.9)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(64, 38);
    ctx.lineTo(64, 86);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(50, 56);
    ctx.lineTo(78, 56);
    ctx.stroke();
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
};

const UnitMarker = memo(({ placement, baseHeight, isCursor, isSelected, isStacked }: UnitMarkerProps) => {
  const color = UNIT_SIDE_COLORS[placement.side];
  const markerY = baseHeight + 0.28 + (isSelected && isStacked ? 0.32 : 0);
  const classId = placement.classId.toLowerCase();
  const markerLabel = `${UNIT_SIDE_SHORT[placement.side]}-${classId.slice(0, 1).toUpperCase()}`;
  const unitTexture = useMemo(() => buildUnitPlaceholderTexture(classId, color), [classId, color]);
  const groupRef = useRef<Group | null>(null);
  const selectedRingRef = useRef<Mesh | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const bobOffset = useMemo(() => Math.random() * Math.PI * 2, []);
  const showLabel = isSelected || isCursor || isHovered;
  const hp = placement.hp ?? 0;
  const maxHp = placement.maxHp ?? 0;
  const hpRatio = maxHp > 0 ? Math.max(0, Math.min(1, hp / maxHp)) : 0;

  useFrame(({ clock }) => {
    const elapsed = clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.position.y = markerY + Math.sin(elapsed * 1.8 + bobOffset) * 0.02 + (isSelected ? 0.02 : 0);
    }

    if (selectedRingRef.current) {
      const scale = isSelected ? 1.08 + Math.sin(elapsed * 6 + bobOffset) * 0.08 : 1;
      selectedRingRef.current.scale.set(scale, scale, scale);
    }
  });

  useEffect(() => {
    return () => {
      unitTexture?.dispose();
    };
  }, [unitTexture]);

  return (
    <group
      ref={groupRef}
      position={[placement.x, markerY, placement.y]}
      onPointerOver={() => setIsHovered(true)}
      onPointerOut={() => setIsHovered(false)}
    >
      {unitTexture ? (
        <sprite scale={[0.58, 0.58, 0.58]} position={[0, 0.1, 0]}>
          <spriteMaterial map={unitTexture} transparent depthWrite={false} />
        </sprite>
      ) : null}
      <mesh position={[0, -0.2, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.2, 0.08, 14]} />
        <meshStandardMaterial color="#0f172a" roughness={0.92} metalness={0.02} />
      </mesh>
      <mesh position={[0, 0.38, 0]} castShadow>
        <ringGeometry args={[0.08, 0.13, 28]} />
        <meshStandardMaterial color={color} side={DoubleSide} roughness={0.26} metalness={0.05} />
      </mesh>
      {isCursor ? (
        <mesh position={[0, 0.58, 0]}>
          <ringGeometry args={[0.22, 0.28, 28]} />
          <meshBasicMaterial color={color} toneMapped={false} transparent opacity={0.92} side={DoubleSide} />
        </mesh>
      ) : null}
      {isSelected ? (
        <mesh ref={selectedRingRef} position={[0, 0.78, 0]}>
          <ringGeometry args={[0.27, 0.33, 28]} />
          <meshBasicMaterial color="#fde68a" toneMapped={false} transparent opacity={0.9} side={DoubleSide} />
        </mesh>
      ) : null}
      {showLabel ? (
        <Html
          center
          distanceFactor={12}
          position={[0, 0.96, 0]}
          transform={false}
        >
          <div
            style={{
              pointerEvents: "none",
              transform: "translate3d(-50%, -50%, 0)",
              whiteSpace: "nowrap",
              fontSize: "10px",
              fontFamily: "Arial, sans-serif",
              color,
              background: "rgba(2, 6, 23, 0.72)",
              border: `1px solid ${color}`,
              borderRadius: "999px",
              padding: "1px 4px",
              fontWeight: 700,
              lineHeight: 1.2,
            }}
          >
            {markerLabel}
          </div>
        </Html>
      ) : null}
      {placement.maxHp ? (
        <Html center distanceFactor={12} position={[0, 1.13, 0]} transform={false}>
          <div
            style={{
              pointerEvents: "none",
              transform: "translate3d(-50%, -50%, 0)",
              width: "46px",
              background: "rgba(2,6,23,0.85)",
              border: "1px solid rgba(148,163,184,0.45)",
              borderRadius: "4px",
              padding: "2px",
            }}
          >
            <div style={{ height: "5px", borderRadius: "3px", background: "rgba(148,163,184,0.25)" }}>
              <div
                style={{
                  height: "5px",
                  borderRadius: "3px",
                  width: `${Math.floor(hpRatio * 100)}%`,
                  background: hpRatio > 0.5 ? "#22c55e" : hpRatio > 0.25 ? "#f59e0b" : "#ef4444",
                }}
              />
            </div>
          </div>
        </Html>
      ) : null}
      {isCursor ? (
        <mesh position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.29, 0.335, 28]} />
          <meshBasicMaterial color="#fbbf24" />
        </mesh>
      ) : null}
    </group>
  );
});

UnitMarker.displayName = "UnitMarker";

export const MapCanvas = ({
  width,
  height,
  tiles,
  unitPlacements,
  tileArtStyle,
  cursor,
  moveHighlightTiles = [],
  attackHighlightTiles = [],
  damagePopups = [],
  selectedSetPieceUnitIndex,
  onTileAction,
}: MapCanvasProps) => {
  const moveHighlightKeys = useMemo(() => new Set(moveHighlightTiles.map(tile => `${tile.x}:${tile.y}`)), [moveHighlightTiles]);
  const attackHighlightKeys = useMemo(
    () => new Set(attackHighlightTiles.map(tile => `${tile.x}:${tile.y}`)),
    [attackHighlightTiles]
  );
  const [tileTextures, setTileTextures] = useState<TileTextureMap>({});
  const tileHeights = useMemo(() => {
    const heights = new Map<string, number>();
    for (const tile of tiles) {
      heights.set(`${tile.x}:${tile.y}`, BASE_TILE_HEIGHT + tile.elevation * ELEVATION_STEP_HEIGHT);
    }
    return heights;
  }, [tiles]);
  const stackCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const placement of unitPlacements) {
      const key = `${placement.x}:${placement.y}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [unitPlacements]);

  useEffect(() => {
    if (tileArtStyle === "flat") {
      setTileTextures({});
      return;
    }

    let cancelled = false;
    const loader = new TextureLoader();
    const loadedTextures: Texture[] = [];

    const loadTextures = async () => {
      const entries = await Promise.all(
        TILE_TYPES.map(async tileType => {
          const textureUrl = `/api/assets/tiles/${tileArtStyle}/${tileType}`;
          try {
            const texture = await loader.loadAsync(textureUrl);
            texture.colorSpace = SRGBColorSpace;
            texture.magFilter = NearestFilter;
            texture.minFilter = NearestFilter;
            texture.generateMipmaps = false;
            texture.needsUpdate = true;
            loadedTextures.push(texture);
            return [tileType, texture] as const;
          } catch {
            return null;
          }
        })
      );

      if (cancelled) {
        return;
      }

      const textureMap: TileTextureMap = {};
      for (const entry of entries) {
        if (!entry) {
          continue;
        }

        textureMap[entry[0]] = entry[1];
      }

      setTileTextures(textureMap);
    };

    void loadTextures();

    return () => {
      cancelled = true;
      for (const texture of loadedTextures) {
        texture.dispose();
      }
    };
  }, [tileArtStyle]);

  return (
    <div className="h-full min-h-0 w-full overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
      <Canvas shadows camera={{ position: [0, 16, 16], fov: 48 }}>
        <color attach="background" args={["#020617"]} />
        <ambientLight intensity={0.5} />
        <directionalLight castShadow position={[10, 16, 8]} intensity={1.15} shadow-mapSize-width={2048} shadow-mapSize-height={2048} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[Math.max(width, height) + 8, Math.max(width, height) + 8]} />
          <meshStandardMaterial color="#0b1220" />
        </mesh>

        <group position={[-width / 2 + 0.5, 0, -height / 2 + 0.5]}>
          {tiles.map(tile => (
            <TileMesh
              key={`${tile.x}-${tile.y}`}
              tile={tile}
              isCursor={cursor ? tile.x === cursor.x && tile.y === cursor.y : false}
              isMoveHighlight={moveHighlightKeys.has(`${tile.x}:${tile.y}`)}
              isAttackHighlight={attackHighlightKeys.has(`${tile.x}:${tile.y}`)}
              texture={tileTextures[tile.tileType]}
              onTileAction={onTileAction}
            />
          ))}
          {unitPlacements.map((placement, index) => (
            <UnitMarker
              key={`${placement.x}-${placement.y}-${placement.side}-${placement.classId}-${index}`}
              placement={placement}
              baseHeight={tileHeights.get(`${placement.x}:${placement.y}`) ?? BASE_TILE_HEIGHT}
              isCursor={cursor ? placement.x === cursor.x && placement.y === cursor.y : false}
              isSelected={selectedSetPieceUnitIndex !== null && selectedSetPieceUnitIndex === index}
              isStacked={(stackCounts.get(`${placement.x}:${placement.y}`) ?? 0) > 1}
            />
          ))}
          {damagePopups.map(popup => {
            const baseHeight = tileHeights.get(`${popup.x}:${popup.y}`) ?? BASE_TILE_HEIGHT;
            return (
              <group key={popup.id} position={[popup.x, baseHeight + 1.35, popup.y]}>
                <Html center distanceFactor={6} transform={false}>
                  <div
                    style={{
                      pointerEvents: "none",
                      transform: "translate3d(-50%, -50%, 0)",
                      fontFamily: '"Press Start 2P", monospace',
                      color: "#fbbf24",
                      fontWeight: 800,
                      fontSize: "28px",
                      textShadow:
                        "0 0 8px rgba(0,0,0,1), 0 0 16px rgba(239,68,68,0.8), 0 2px 0 #7f1d1d",
                      WebkitTextStroke: "1px #991b1b",
                    }}
                  >
                    -{popup.amount}
                  </div>
                </Html>
              </group>
            );
          })}
        </group>

        <gridHelper
          args={[Math.max(width, height), Math.max(width, height), "#334155", "#1e293b"]}
          position={[0, 0.01, 0]}
        />

        <OrbitControls
          enablePan
          enableZoom
          minDistance={6}
          maxDistance={30}
          minPolarAngle={Math.PI / 6}
          maxPolarAngle={Math.PI / 2.1}
        />
      </Canvas>
    </div>
  );
};
