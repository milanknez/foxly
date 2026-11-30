"use client";

import React, { useState } from "react";
import { Upload, X, Loader2 } from "lucide-react";

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  tableId: string;
  onImportSuccess: () => void;
}

export function ImportModal({
  isOpen,
  onClose,
  tableId,
  onImportSuccess,
}: ImportModalProps) {
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleClose = () => {
    setImportFile(null);
    setImporting(false);
    setImportMsg(null);
    onClose();
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFile) return;

    setImporting(true);
    setImportMsg(null);

    const formData = new FormData();
    formData.append("file", importFile);

    try {
      const res = await fetch(`/api/tables/${tableId}/import`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Chyba při importu");
      }

      const data = await res.json();
      setImportMsg(`Úspěšně naimportováno ${data.count} řádků.`);
      onImportSuccess();
      setTimeout(() => {
        handleClose();
      }, 1500);
    } catch (err: any) {
      alert(err.message || "Import selhal.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Upload className="w-4 h-4 text-emerald-600" /> Importovat data z Excelu (.xlsx)
          </h3>
          <button onClick={handleClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleImportSubmit} className="p-5 space-y-4 text-xs">
          <p className="text-slate-600">
            Vyberte soubor <strong>.xlsx</strong> nebo <strong>.csv</strong>. Systém automaticky
            spáruje sloupce podle názvů v hlavičce.
          </p>

          {importMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold">
              {importMsg}
            </div>
          )}

          <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-emerald-500 transition-colors bg-slate-50">
            <input
              type="file"
              accept=".xlsx, .xls, .csv"
              onChange={(e) => setImportFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-100 file:text-emerald-800 hover:file:bg-emerald-200 cursor-pointer"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-3 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold cursor-pointer"
            >
              Zavřít
            </button>
            <button
              type="submit"
              disabled={!importFile || importing}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              {importing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Zahájit import
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
