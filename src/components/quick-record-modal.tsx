"use client";

import React, { useState } from "react";
import {
  X,
  Plus,
  Loader2,
  Type,
  AlignLeft,
  Hash,
  DollarSign,
  Calendar,
  CheckSquare,
  Paperclip,
  Image as ImageIcon,
  Globe,
  Tag,
  Link2,
} from "lucide-react";
import { useDialog } from "@/components/ui/dialog-provider";

interface Column {
  id: string;
  key: string;
  label: string;
  type: string;
  isRequired?: boolean;
  isPrimary?: boolean;
  defaultValue?: unknown;
  config?: Record<string, unknown>;
}

interface QuickRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  tableId: string;
  tableName: string;
  columns: Column[];
  initialData?: Record<string, unknown>;
  onSuccess: (newRecord: { id: string; data: Record<string, unknown> }) => void;
}

export default function QuickRecordModal({
  isOpen,
  onClose,
  tableId,
  tableName,
  columns,
  initialData = {},
  onSuccess,
}: QuickRecordModalProps) {
  const { alert } = useDialog();
  const [formData, setFormData] = useState<Record<string, unknown>>(() => {
    const init: Record<string, unknown> = { ...initialData };
    columns.forEach((col) => {
      if (init[col.key] === undefined) {
        if (col.type === "CHECKBOX") init[col.key] = false;
        else if (col.type === "NUMBER" || col.type === "CURRENCY") init[col.key] = "";
        else if (col.defaultValue !== null && col.defaultValue !== undefined) {
          init[col.key] = col.defaultValue;
        } else {
          init[col.key] = "";
        }
      }
    });
    return init;
  });

  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleChange = (key: string, value: unknown) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Kontrola povinných polí
    for (const col of columns) {
      if (col.isRequired) {
        const val = formData[col.key];
        if (val === undefined || val === null || String(val).trim() === "") {
          await alert(`Pole "${col.label}" je povinné.`);
          return;
        }
      }
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/tables/${tableId}/records`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: formData }),
      });

      const resData = await res.json();
      if (!res.ok) {
        throw new Error(resData.error || "Chyba při zakládání záznamu.");
      }

      onSuccess(resData.record);
      onClose();
    } catch (err) {
      console.error("QuickRecordModal error:", err);
      await alert(err instanceof Error ? err.message : "Chyba při zakládání záznamu");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
        {/* Hlavička */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Nový záznam: {tableName}
              </h3>
              <p className="text-[11px] text-slate-500">
                Rychlé založení nového záznamu do číselníku
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Formulářová pole */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-3.5">
          {columns.map((col) => {
            const val = formData[col.key];

            return (
              <div key={col.id} className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <span>{col.label}</span>
                  {col.isRequired && <span className="text-rose-500">*</span>}
                  {col.isPrimary && (
                    <span className="text-[9px] bg-blue-50 text-blue-600 px-1 rounded font-normal">
                      Primární
                    </span>
                  )}
                </label>

                {col.type === "CHECKBOX" ? (
                  <label className="flex items-center gap-2 cursor-pointer pt-0.5">
                    <input
                      type="checkbox"
                      checked={!!val}
                      onChange={(e) => handleChange(col.key, e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-xs text-slate-600">{val ? "Ano" : "Ne"}</span>
                  </label>
                ) : col.type === "LONG_TEXT" ? (
                  <textarea
                    rows={3}
                    value={val !== undefined && val !== null ? String(val) : ""}
                    onChange={(e) => handleChange(col.key, e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    placeholder={`Zadejte ${col.label.toLowerCase()}...`}
                  />
                ) : col.type === "NUMBER" || col.type === "CURRENCY" ? (
                  <input
                    type="number"
                    step="any"
                    value={val !== undefined && val !== null ? String(val) : ""}
                    onChange={(e) =>
                      handleChange(col.key, e.target.value === "" ? "" : Number(e.target.value))
                    }
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                    placeholder="0"
                  />
                ) : col.type === "DATE" ? (
                  <input
                    type="date"
                    value={val ? String(val).split("T")[0] : ""}
                    onChange={(e) => handleChange(col.key, e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                ) : (
                  <input
                    type="text"
                    value={val !== undefined && val !== null ? String(val) : ""}
                    onChange={(e) => handleChange(col.key, e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    placeholder={`Zadejte ${col.label.toLowerCase()}...`}
                  />
                )}
              </div>
            );
          })}

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-semibold transition-colors"
            >
              Zrušit
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Ukládám...</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Vytvořit a vybrat</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
