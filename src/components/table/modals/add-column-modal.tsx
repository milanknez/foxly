"use client";

import React, { useState } from "react";
import { SlidersHorizontal, X, Sparkles } from "lucide-react";

interface AddColumnModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingKeys: string[];
  onCreateColumn: (col: {
    label: string;
    key: string;
    type: string;
    required: boolean;
  }) => Promise<void> | void;
}

function slugifyColumnKey(text: string): string {
  const map: Record<string, string> = {
    á: "a", č: "c", ď: "d", é: "e", ě: "e", í: "i", ň: "n",
    ó: "o", ř: "r", š: "s", ť: "t", ú: "u", ů: "u", ý: "y", ž: "z",
  };
  const normalized = text
    .toLowerCase()
    .split("")
    .map((char) => map[char] || char)
    .join("");

  const clean = normalized
    .replace(/[^a-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");

  return `fld_${clean || "col"}`;
}

function generateUniqueColumnKey(base: string, existingKeys: Set<string>): string {
  if (!existingKeys.has(base)) return base;
  let i = 2;
  while (existingKeys.has(`${base}_${i}`)) {
    i++;
  }
  return `${base}_${i}`;
}

export function AddColumnModal({
  isOpen,
  onClose,
  existingKeys,
  onCreateColumn,
}: AddColumnModalProps) {
  const [newColLabel, setNewColLabel] = useState("");
  const [newColKey, setNewColKey] = useState("");
  const [isNewColKeyManual, setIsNewColKeyManual] = useState(false);
  const [newColType, setNewColType] = useState("TEXT");
  const [newColRequired, setNewColRequired] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleClose = () => {
    setNewColLabel("");
    setNewColKey("");
    setIsNewColKeyManual(false);
    setNewColType("TEXT");
    setNewColRequired(false);
    setSaving(false);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColLabel.trim()) return;

    const existingSet = new Set(existingKeys);
    const finalKey = newColKey.trim()
      ? newColKey.trim()
      : generateUniqueColumnKey(slugifyColumnKey(newColLabel), existingSet);

    setSaving(true);
    try {
      await onCreateColumn({
        label: newColLabel.trim(),
        key: finalKey,
        type: newColType,
        required: newColRequired,
      });
      handleClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <SlidersHorizontal className="w-4 h-4 text-blue-600" /> Přidat nový sloupec
          </h3>
          <button onClick={handleClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Název sloupce</label>
            <input
              type="text"
              required
              value={newColLabel}
              onChange={(e) => {
                const val = e.target.value;
                setNewColLabel(val);
                if (!isNewColKeyManual) {
                  const existingSet = new Set(existingKeys);
                  setNewColKey(generateUniqueColumnKey(slugifyColumnKey(val), existingSet));
                }
              }}
              placeholder="např. Telefon, Množství..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block font-semibold text-slate-700">Systémový klíč (Key)</label>
              <button
                type="button"
                onClick={() => {
                  setIsNewColKeyManual(false);
                  const existingSet = new Set(existingKeys);
                  setNewColKey(generateUniqueColumnKey(slugifyColumnKey(newColLabel), existingSet));
                }}
                className="text-[10px] text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
                title="Vygenerovat klíč automaticky z názvu"
              >
                <Sparkles className="w-2.5 h-2.5" /> Generovat z názvu
              </button>
            </div>
            <input
              type="text"
              value={newColKey}
              onChange={(e) => {
                const v = e.target.value;
                setNewColKey(v);
                setIsNewColKeyManual(!!v.trim());
              }}
              placeholder="např. fld_telefon"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono text-xs bg-slate-50"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              Identifikátor pole pro databázi a API (např. <code>fld_telefon</code>)
            </p>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Datový typ</label>
            <select
              value={newColType}
              onChange={(e) => setNewColType(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
            >
              <option value="TEXT">Krátký text</option>
              <option value="LONG_TEXT">Dlouhý text / Poznámka</option>
              <option value="NUMBER">Číslo</option>
              <option value="CURRENCY">Měna (Kč / €)</option>
              <option value="DATE">Datum</option>
              <option value="CHECKBOX">Přepínač (Ano / Ne)</option>
              <option value="FILE">Soubor / Dokument (PDF, atd.)</option>
              <option value="IMAGE">Obrázek</option>
              <option value="URL">Webový odkaz (URL)</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="req_cb"
              checked={newColRequired}
              onChange={(e) => setNewColRequired(e.target.checked)}
              className="w-4 h-4 rounded text-blue-600"
            />
            <label htmlFor="req_cb" className="text-slate-700 font-medium cursor-pointer">
              Povinné pole
            </label>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-3 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold cursor-pointer"
            >
              Zrušit
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Ukládám..." : "Uložit sloupec"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
