import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { battleApi, gameApi } from "@/lib/game-api";
import type { SetPieceSummary } from "@/shared/game-types";

export function SetPiecesPage() {
  const [setPieces, setSetPieces] = useState<SetPieceSummary[]>([]);
  const [launchingSetPieceId, setLaunchingSetPieceId] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    void gameApi
      .listSetPieces()
      .then(presets => setSetPieces(presets))
      .catch(() => {
        setSetPieces([]);
      });
  }, []);

  const handlePlay = async (setPieceId: number) => {
    setLaunchingSetPieceId(setPieceId);
    setErrorMessage(null);
    try {
      const match = await battleApi.createBattleMatch(setPieceId);
      navigate(`/battle/${match.id}?player=1`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to start battle");
    } finally {
      setLaunchingSetPieceId(null);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-5xl space-y-4 p-3">
        <Card className="border-slate-700 bg-slate-900/70 text-slate-100">
          <CardHeader className="space-y-1 pb-3">
            <CardTitle className="text-2xl">Set Piece Presets</CardTitle>
            <CardDescription className="text-xs text-slate-300">
              Create, organize, and open preset placement blueprints for match flow.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button asChild>
              <Link to="/set-piece/new/editor" className="inline-flex h-8 items-center rounded-md bg-cyan-600 px-3 text-xs text-white hover:bg-cyan-500">
                Create New Set Piece
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="border-slate-700 bg-slate-900/70 text-slate-100">
          <CardHeader className="space-y-1 pb-3">
            <CardTitle className="text-lg">Presets</CardTitle>
            <CardDescription className="text-xs text-slate-300">Open any preset to start editing its unit layout.</CardDescription>
          </CardHeader>
          <CardContent>
            {errorMessage ? <p className="mb-2 text-xs text-rose-300">{errorMessage}</p> : null}
            <ul className="space-y-1">
              {setPieces.length === 0 ? <li className="text-slate-400">No set pieces created yet.</li> : null}
              {setPieces.map(item => (
                <li key={item.id} className="rounded border border-slate-700 bg-slate-950/80 p-2">
                  <p className="font-semibold text-emerald-300">{item.name}</p>
                  <p className="text-slate-300">
                    {item.playerOneName} vs {item.playerTwoName}
                  </p>
                  <p className="text-slate-400">
                    {item.mapName} · Units {item.unitCount}
                  </p>
                  <Button asChild className="mt-2 h-7 bg-cyan-700 text-[11px] hover:bg-cyan-600">
                    <Link to={`/set-piece/${item.id}/editor`}>Resume Edit</Link>
                  </Button>
                  <Button
                    className="mt-2 ml-2 h-7 bg-emerald-700 text-[11px] hover:bg-emerald-600"
                    disabled={launchingSetPieceId === item.id}
                    onClick={() => {
                      void handlePlay(item.id);
                    }}
                  >
                    {launchingSetPieceId === item.id ? "Starting..." : "Play"}
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
