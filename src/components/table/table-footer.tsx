"use client";

import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

interface TableFooterProps {
  pageIndex: number;
  totalPages: number;
  pageSize: number;
  totalRecords: number;
  activeFilterCount: number;
  showTotals: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onClearFilters: () => void;
  onToggleTotals: () => void;
}

export function TableFooter({
  pageIndex,
  totalPages,
  pageSize,
  totalRecords,
  activeFilterCount,
  showTotals,
  onPageChange,
  onPageSizeChange,
  onClearFilters,
  onToggleTotals,
}: TableFooterProps) {
  return (
    <div className="bg-white border-t border-slate-200 px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0 text-xs text-slate-600 select-none">
      {/* Vlevo: Tlačítko Odstranit filtr */}
      <button
        onClick={onClearFilters}
        disabled={activeFilterCount === 0}
        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
          activeFilterCount > 0
            ? "bg-[#eaf2ff] hover:bg-[#d8e8ff] text-[#1e60f0] border-[#c3daf9] shadow-sm cursor-pointer"
            : "bg-slate-100 text-slate-400 border-slate-200 cursor-default opacity-60"
        }`}
      >
        <span className="w-3.5 h-3.5 rounded-full border border-current flex items-center justify-center text-[9px] font-bold">
          ⊙
        </span>
        <span>Odstranit filtr</span>
      </button>

      {/* Uprostřed: Stránkování |< < 1 2 > >|  25 v  Počet řádků: X */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1">
          <button
            onClick={() => onPageChange(1)}
            disabled={pageIndex <= 1}
            title="První strana"
            className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => onPageChange(Math.max(1, pageIndex - 1))}
            disabled={pageIndex <= 1}
            title="Předchozí strana"
            className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Čísla stránek */}
          {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
            let pNum = i + 1;
            if (totalPages > 5 && pageIndex > 3) {
              pNum = Math.min(pageIndex - 2 + i, totalPages - (4 - i));
            }
            return (
              <button
                key={pNum}
                onClick={() => onPageChange(pNum)}
                className={`w-7 h-7 rounded text-xs font-semibold transition-colors cursor-pointer ${
                  pageIndex === pNum
                    ? "bg-[#eaf2ff] text-[#1e60f0] font-bold border border-[#c3daf9]"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {pNum}
              </button>
            );
          })}

          <button
            onClick={() => onPageChange(Math.min(totalPages, pageIndex + 1))}
            disabled={pageIndex >= totalPages}
            title="Další strana"
            className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onPageChange(totalPages)}
            disabled={pageIndex >= totalPages}
            title="Poslední strana"
            className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
        </div>

        {/* Volba počtu řádků na stranu */}
        <div className="flex items-center gap-1.5">
          <select
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
            }}
            className="px-2 py-1 text-xs bg-white border border-slate-300 rounded hover:border-slate-400 focus:outline-none cursor-pointer"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
          <span className="text-slate-500 text-xs">
            Počet řádků: <strong className="text-slate-800">{totalRecords}</strong>
          </span>
        </div>
      </div>

      {/* Vpravo: Tlačítko součtů Σ */}
      <div className="flex items-center gap-2">
        <button
          onClick={onToggleTotals}
          title="Přepnout zobrazení součtů (Σ)"
          className={`w-7 h-7 rounded text-sm font-bold flex items-center justify-center transition-colors border cursor-pointer ${
            showTotals
              ? "bg-[#eaf2ff] text-[#1e60f0] border-[#c3daf9]"
              : "bg-white text-slate-500 border-slate-200 hover:bg-slate-100"
          }`}
        >
          Σ
        </button>
      </div>
    </div>
  );
}
