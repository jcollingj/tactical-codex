interface ActionBarAction {
  label: string;
  shortcut: string;
  enabled: boolean;
  active: boolean;
}

interface ActionBarProps {
  actions: ActionBarAction[];
  onAction: (shortcut: string) => void;
}

export function ActionBar({ actions, onAction }: ActionBarProps) {
  return (
    <div className="animate-hud-slide-up pointer-events-none absolute bottom-3 left-1/2 z-10 -translate-x-1/2">
      <div className="flex gap-1.5 rounded border border-slate-600/60 bg-slate-950/80 px-2 py-1.5 backdrop-blur-sm">
        {actions.map(action => (
          <button
            key={action.shortcut}
            type="button"
            disabled={!action.enabled}
            onClick={() => onAction(action.shortcut)}
            className={[
              "pointer-events-auto rounded px-3 py-1.5 transition-colors",
              "font-pixel text-[8px] uppercase",
              action.active
                ? "animate-hud-focus-ring border border-amber-400/80 bg-amber-400/20 text-amber-200"
                : action.enabled
                  ? "border border-slate-600/60 bg-slate-800/60 text-slate-300 hover:bg-slate-700/60 hover:text-slate-100"
                  : "border border-slate-700/40 bg-slate-900/40 text-slate-600",
            ].join(" ")}
          >
            <span className="block">{action.label}</span>
            <span
              className={`mt-0.5 block text-[7px] ${action.active ? "text-amber-400" : "text-slate-500"}`}
            >
              {action.shortcut}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export type { ActionBarAction };
