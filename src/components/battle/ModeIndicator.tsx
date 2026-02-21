type KeyboardMode = "idle" | "move-select" | "attack-select" | "attack-confirm";

interface ModeIndicatorProps {
  mode: KeyboardMode;
  errorMessage: string | null;
}

const MODE_CONFIG: Record<
  Exclude<KeyboardMode, "idle">,
  { label: string; color: string }
> = {
  "move-select": { label: "Move Select", color: "border-emerald-400/80 bg-emerald-400/15 text-emerald-300" },
  "attack-select": { label: "Attack Select", color: "border-rose-400/80 bg-rose-400/15 text-rose-300" },
  "attack-confirm": { label: "Confirm Attack", color: "border-amber-400/80 bg-amber-400/15 text-amber-300" },
};

export function ModeIndicator({ mode, errorMessage }: ModeIndicatorProps) {
  if (mode === "idle" && !errorMessage) {
    return null;
  }

  const config = mode !== "idle" ? MODE_CONFIG[mode] : null;

  return (
    <div className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2">
      <div className="flex flex-col items-center gap-1">
        {config ? (
          <span
            className={`font-pixel rounded-full border px-3 py-1 text-[8px] ${config.color}`}
          >
            {config.label}
          </span>
        ) : null}
        {errorMessage ? (
          <span className="font-pixel rounded border border-rose-500/60 bg-slate-950/80 px-2 py-1 text-[7px] text-rose-300 backdrop-blur-sm">
            {errorMessage}
          </span>
        ) : null}
      </div>
    </div>
  );
}
