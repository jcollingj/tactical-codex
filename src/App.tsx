import { Navigate, Route, BrowserRouter, Routes } from "react-router-dom";
import { SetPieceEditorPage } from "./pages/SetPieceEditorPage";
import { SetPiecesPage } from "./pages/SetPiecesPage";
import { BattlePage } from "./pages/BattlePage";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/set-pieces" replace />} />
        <Route path="/set-pieces" element={<SetPiecesPage />} />
        <Route path="/set-piece/new/editor" element={<SetPieceEditorPage />} />
        <Route path="/set-piece/:setPieceId/editor" element={<SetPieceEditorPage />} />
        <Route path="/battle/:matchId" element={<BattlePage />} />
        <Route path="*" element={<Navigate to="/set-pieces" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
