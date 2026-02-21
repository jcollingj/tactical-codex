interface ActiveUnitStatsProps {
  hp: number;
  maxHp: number;
  actionAvailable: boolean;
  movePointsRemaining: number;
}

function HpPips({ hp, maxHp }: { hp: number; maxHp: number }) {
  const isCritical = hp > 0 && hp <= Math.ceil(maxHp * 0.25);
  const pips = [];

  for (let i = 0; i < maxHp; i++) {
    const filled = i < hp;
    let className = "hp-pip hp-pip--empty";
    if (filled && isCritical) {
      className = "hp-pip hp-pip--critical";
    } else if (filled) {
      className = "hp-pip hp-pip--filled";
    }
    pips.push(<span key={i} className={className} />);
  }

  return <div className="flex flex-wrap gap-0.5">{pips}</div>;
}

function HpBar({ hp, maxHp }: { hp: number; maxHp: number }) {
  const ratio = maxHp > 0 ? hp / maxHp : 0;
  const isCritical = hp > 0 && hp <= Math.ceil(maxHp * 0.25);
  const barColor = isCritical ? "bg-red-500" : "bg-green-500";

  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-24 overflow-hidden rounded-sm bg-gray-700">
        <div
          className={`h-full transition-all duration-300 ${barColor}`}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
      <span className="font-pixel text-[8px] text-slate-300">
        {hp}/{maxHp}
      </span>
    </div>
  );
}

export function ActiveUnitStats({
  hp,
  maxHp,
  actionAvailable,
  movePointsRemaining,
}: ActiveUnitStatsProps) {
  return (
    <div className="animate-hud-slide-right pointer-events-none absolute right-3 top-3 z-10">
      <div className="rounded border border-slate-600/60 bg-slate-950/80 px-3 py-2 backdrop-blur-sm">
        <p className="font-pixel text-[8px] uppercase tracking-wider text-slate-400">
          HP
        </p>
        <div className="mt-1">
          {maxHp <= 20 ? (
            <HpPips hp={hp} maxHp={maxHp} />
          ) : (
            <HpBar hp={hp} maxHp={maxHp} />
          )}
        </div>

        <div className="mt-2 flex gap-3">
          <div>
            <p className="font-pixel text-[7px] text-slate-500">ACT</p>
            <p
              className={`font-pixel text-[9px] ${actionAvailable ? "text-emerald-400" : "text-slate-600"}`}
            >
              {actionAvailable ? "RDY" : "---"}
            </p>
          </div>
          <div>
            <p className="font-pixel text-[7px] text-slate-500">MOV</p>
            <p className="font-pixel text-[9px] text-cyan-300">
              {movePointsRemaining}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
