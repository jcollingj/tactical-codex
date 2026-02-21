type CardMode = "attack-select" | "attack-confirm";

interface AttackTargetCardProps {
  mode: CardMode;
  targetClassId: string;
  targetHp: number;
  targetMaxHp: number;
  targetX: number;
  targetY: number;
}

export function AttackTargetCard({
  mode,
  targetClassId,
  targetHp,
  targetMaxHp,
  targetX,
  targetY,
}: AttackTargetCardProps) {
  const borderColor =
    mode === "attack-confirm"
      ? "border-amber-400/80"
      : "border-rose-400/80";

  const headerColor =
    mode === "attack-confirm" ? "text-amber-300" : "text-rose-300";

  const pips = [];
  const pipCount = Math.min(targetMaxHp, 20);
  const isCritical = targetHp > 0 && targetHp <= Math.ceil(targetMaxHp * 0.25);

  for (let i = 0; i < pipCount; i++) {
    const filled = i < targetHp;
    let className = "hp-pip hp-pip--empty";
    if (filled && isCritical) {
      className = "hp-pip hp-pip--critical";
    } else if (filled) {
      className = "hp-pip hp-pip--filled";
    }
    pips.push(<span key={i} className={className} />);
  }

  return (
    <div className="animate-hud-slide-right pointer-events-none absolute bottom-3 right-3 z-10">
      <div
        className={`rounded border bg-slate-950/80 px-3 py-2 backdrop-blur-sm ${borderColor}`}
      >
        <p className={`font-pixel text-[8px] uppercase ${headerColor}`}>
          Target
        </p>
        <p className="font-pixel mt-1 text-[9px] text-slate-200">
          {targetClassId}
        </p>
        <div className="mt-1 flex flex-wrap gap-0.5">{pips}</div>
        {targetMaxHp > 20 ? (
          <p className="font-pixel mt-0.5 text-[8px] text-slate-400">
            {targetHp}/{targetMaxHp}
          </p>
        ) : null}
        <p className="font-pixel mt-1 text-[7px] text-slate-500">
          ({targetX},{targetY})
        </p>
        <p className="font-pixel mt-1.5 text-[7px] text-slate-400">
          {mode === "attack-confirm"
            ? "ENTER confirm · ESC cancel"
            : "ENTER select · ESC cancel"}
        </p>
      </div>
    </div>
  );
}
