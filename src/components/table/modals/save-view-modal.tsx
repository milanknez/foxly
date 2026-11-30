"use client";

import React, { useState } from "react";
import { Bookmark, X, SlidersHorizontal, Loader2, Save } from "lucide-react";

interface SaveViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (name: string, isDefault: boolean) => Promise<void> | void;
  saving?: boolean;
}

export function SaveViewModal({
  isOpen,
  onClose,
  onSave,
  saving = false,
}: SaveViewModalProps) {
  const [saveViewName, setSaveViewName] = useState("");
  const [saveViewIsDefault, setSaveViewIsDefault] = useState(false);

  if (!isOpen) return null;

  const handleClose = () => {
    setSaveViewName("");
    setSaveViewIsDefault(false);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saveViewName.trim()) return;
    await onSave(saveViewName.trim(), saveViewIsDefault);
    handleClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-[#1e60f0]" />
            <h3 className="text-sm font-bold text-slate-900">Uložit nastavení zobrazení</h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Název pohledu
            </label>
            <input
              type="text"
              required
              placeholder="např. Výchozí přehled, Finanční pohled..."
              value={saveViewName}
              onChange={(e) => setSaveViewName(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1e60f0] focus:ring-1 focus:ring-[#1e60f0]"
              autoFocus
            />
          </div>

          <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-3 text-[11px] text-slate-600 space-y-1">
            <div className="font-semibold text-blue-900 flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#1e60f0]" />
              <span>Co se do pohledu uloží:</span>
            </div>
            <ul className="list-disc list-inside text-slate-600 pl-1 space-y-0.5">
              <li>Nastavené šířky všech sloupců</li>
              <li>Pořadí sloupců</li>
              <li>Skryté a zobrazené sloupce</li>
              <li>Aktivní řazení a filtry</li>
            </ul>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={saveViewIsDefault}
              onChange={(e) => setSaveViewIsDefault(e.target.checked)}
              className="w-4 h-4 rounded text-[#1e60f0] cursor-pointer"
            />
            <span className="font-medium">Nastavit jako výchozí pohled pro tabulku</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handleClose}
              className="px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Zrušit
            </button>
            <button
              type="submit"
              disabled={saving || !saveViewName.trim()}
              className="px-4 py-1.5 text-xs font-semibold bg-[#1e60f0] hover:bg-blue-700 text-white rounded-lg shadow-sm transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Uložit pohled</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
