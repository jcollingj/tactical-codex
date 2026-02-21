interface TurnIndicatorProps {
  round: number;
  activeSide: "player1" | "player2" | null;
  activeSideLabel: string;
  activeClassName: string;
  isLocalTurn: boolean;
}

export function TurnIndicator({
  round,
  activeSide,
  activeSideLabel,
  activeClassName,
  isLocalTurn,
}: TurnIndicatorProps) {
  const sideColor =
    activeSide === "player1"
      ? "text-cyan-300"
      : activeSide === "player2"
        ? "text-rose-300"
        : "text-slate-400";

  return (
    <div className="animate-hud-slide-left pointer-events-none absolute left-3 top-3 z-10">
      <div className="rounded border border-slate-600/60 bg-slate-950/80 px-3 py-2 backdrop-blur-sm">
        <p className="font-pixel text-[8px] uppercase tracking-wider text-slate-400">
          Round {round}
        </p>
        <p className={`font-pixel mt-1 text-xs ${sideColor}`}>
          {activeSideLabel}
        </p>
        <p className="font-pixel mt-0.5 text-[8px] text-slate-400">
          {activeClassName}
        </p>
        {isLocalTurn ? (
          <p className="animate-hud-pulse font-pixel mt-1 text-[8px] text-emerald-400">
            YOUR TURN
          </p>
        ) : null}
      </div>
    </div>
  );
}
