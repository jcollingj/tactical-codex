# Battle UI Redesign — Full-Screen Game HUD

## Objective
Replace the two-column admin-panel BattlePage layout (map + sidebar with Cards, dropdowns, and developer controls) with a full-screen map and minimal floating HUD overlays inspired by Fire Emblem, XCOM, and Into the Breach.

## Plan
- Add "Press Start 2P" pixel font via Google Fonts.
- Create CSS keyframe animations for HUD elements (slide-in, pulse, glow, pip-flash).
- Build 6 overlay components: TurnIndicator, ActiveUnitStats, ActionBar, EventFeed, AttackTargetCard, ModeIndicator.
- Rewrite BattlePage JSX to full-screen map with absolutely-positioned HUD overlays.
- Remove old sidebar UI: shadcn Card wrappers, dropdown selects, Join P1/P2 buttons, URL sharing, adjacent move buttons, unit roster.
- Remove dead code: `ADJACENT_MOVE_DELTAS`, `adjacentMoveTargets`, `copyMessage`, `formatLocalSide`, `enemyUnits`, `abilityTargetUnits`, `submitAbility`, URL variables.
- Add W key binding for Wait command, `actionBarActions` memo, `currentAttackTarget` memo, `handleActionBarClick` handler.
- Add battle-complete overlay with winner announcement.

## Acceptance Criteria
- [x] `bun run check` passes (typecheck + lint + knip + test).
- [x] Map fills the entire screen with no sidebar.
- [x] Turn indicator shows in top-left with round number and side color (cyan/rose).
- [x] Active unit stats show segmented HP pips in top-right.
- [x] Action bar appears at bottom-center with Move(M), Attack(A), Ability(B), Wait(W).
- [x] Mode indicator pill appears top-center during move-select/attack-select/attack-confirm.
- [x] Attack target card appears bottom-right during attack modes.
- [x] Event feed shows last 5 events in bottom-left.
- [x] Battle-complete overlay shows winner when match ends.
- [x] All existing keyboard controls preserved (M, A, arrows, Enter, Escape) plus new W key.
- [x] Canvas orbit controls still work (pointer-events pass through HUD).

## Files Created
- `src/styles/battle-hud.css` — keyframe animations and HP pip styles
- `src/components/battle/TurnIndicator.tsx` — top-left turn/round display
- `src/components/battle/ActiveUnitStats.tsx` — top-right HP pips and readiness
- `src/components/battle/ActionBar.tsx` — bottom-center action buttons
- `src/components/battle/EventFeed.tsx` — bottom-left event log
- `src/components/battle/AttackTargetCard.tsx` — bottom-right attack target info
- `src/components/battle/ModeIndicator.tsx` — top-center mode pill and error toast

## Files Modified
- `src/index.html` — added Google Fonts link for "Press Start 2P"
- `src/pages/BattlePage.tsx` — replaced entire JSX return, removed dead code and old imports

## Execution Notes
- Ability (B) button is rendered but disabled pending a future ability-select keyboard mode.
- `socketStatus` state setter is still called by the WebSocket effect but the value is no longer displayed; destructured as `[, setSocketStatus]`.
- `selectedTile` / `setSelectedTile` retained for tile-click-to-move flow via MapCanvas `onTileAction`.

## Completion Notes
All 52 tests pass. Full quality gate (`bun run check`) clean. The battle screen now presents a game-like full-screen experience with keyboard-first HUD overlays instead of the prior admin-panel layout.
