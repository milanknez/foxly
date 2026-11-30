"use client";

import React from "react";
import { RotateCcw, Save, Loader2 } from "lucide-react";

interface TableDirtyBarProps {
  dirtyCount: number;
  savingBatch: boolean;
  onDiscard: () => void;
  onSave: () => void;
}

export function TableDirtyBar({
  dirtyCount,
  savingBatch,
  onDiscard,
  onSave,
}: TableDirtyBarProps) {
  if (dirtyCount <= 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900/95 backdrop-blur-md text-white px-5 py-3 rounded-2xl shadow-2xl border border-slate-700/80 flex items-center gap-4 animate-in fade-in slide-in-from-bottom-5">
      <div className="flex items-center gap-2.5">
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shadow-sm shadow-amber-400" />
        <span className="text-xs font-semibold text-slate-100">
          Máte <strong className="text-amber-300 font-bold">{dirtyCount}</strong>{" "}
          {dirtyCount === 1
            ? "neuložený řádek"
            : dirtyCount < 5
              ? "neuložené řádky"
              : "neuložených řádků"}
        </span>
      </div>

      <div className="h-4 w-px bg-slate-700" />

      <button
        onClick={onDiscard}
        disabled={savingBatch}
        className="px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors font-medium flex items-center gap-1.5 cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>Zahodit změny</span>
      </button>

      <button
        onClick={onSave}
        disabled={savingBatch}
        className="px-4 py-1.5 text-xs bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors font-bold shadow-md shadow-emerald-900/50 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
      >
        {savingBatch ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Ukládám...
          </>
        ) : (
          <>
            <Save className="w-3.5 h-3.5" /> Uložit všechny změny
          </>
        )}
      </button>
    </div>
  );
}
