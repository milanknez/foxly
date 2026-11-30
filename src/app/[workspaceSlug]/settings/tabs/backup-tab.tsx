"use client";

import React from "react";
import { FileArchive, Download, Loader2 } from "lucide-react";

export interface BackupTabProps {
  workspace: {
    apps: any[];
  };
  totalTables: number;
  totalRecords: number;
  storage: {
    usedFormatted: string;
    limitFormatted: string;
    percentage: number;
    usedBytes: number;
    limitBytes: number;
    fileCount: number;
  } | null;
  downloadingBackup: boolean;
  handleDownloadBackup: () => void;
}

export function BackupTab({
  workspace,
  totalTables,
  totalRecords,
  storage,
  downloadingBackup,
  handleDownloadBackup,
}: BackupTabProps) {
  return (
    <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-2xs space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FileArchive className="w-5 h-5 text-blue-600" />
            <span>Kompletní záloha všech tabulek do ZIPu</span>
          </h2>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
            Jedním kliknutím vygenerujete komprimovaný ZIP archiv se všemi daty firmy.
            Každá tabulka bude uložena ve formátu <strong>Excel (.xlsx)</strong> i{" "}
            <strong>strukturovaném JSON</strong> včetně definic sloupců a vazeb.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadBackup}
          disabled={downloadingBackup}
          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-50"
        >
          {downloadingBackup ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          <span>Stáhnout zálohu (ZIP)</span>
        </button>
      </div>

      {/* Statistika dat k zálohování */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2">
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <span className="text-[11px] font-bold text-slate-500 uppercase">
            Aplikace ve firmě
          </span>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {workspace.apps.length}
          </div>
        </div>

        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <span className="text-[11px] font-bold text-slate-500 uppercase">
            Celkem tabulek
          </span>
          <div className="text-2xl font-black text-slate-900 mt-1">{totalTables}</div>
        </div>

        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <span className="text-[11px] font-bold text-slate-500 uppercase">
            Celkem řádků (záznamů)
          </span>
          <div className="text-2xl font-black text-blue-600 mt-1">{totalRecords}</div>
        </div>

        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <span className="text-[11px] font-bold text-slate-500 uppercase flex items-center justify-between">
            <span>Úložiště souborů</span>
            {storage && (
              <span className="text-[10px] text-blue-600 font-mono font-bold">
                {storage.percentage} %
              </span>
            )}
          </span>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {storage?.usedFormatted || "0 MB"}
          </div>
        </div>
      </div>

      <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-xl text-xs text-blue-900 leading-relaxed">
        <strong>Tip pro bezpečnost:</strong> Doporučujeme pravidelně stahovat kompletní zálohu
        před rozsáhlými hromadnými úpravami nebo reorganizací datové struktury firemních agend.
      </div>
    </div>
  );
}
