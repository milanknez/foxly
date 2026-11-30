"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Search,
  Loader2,
  Trash2,
  Edit2,
  ChevronLeft,
  ChevronRight,
  Filter,
  DollarSign,
  Hash,
  ExternalLink,
} from "lucide-react";
import QuickRecordModal from "./quick-record-modal";
import { useDialog } from "@/components/ui/dialog-provider";

interface Column {
  id: string;
  key: string;
  label: string;
  type: string;
  isPrimary?: boolean;
  isRequired?: boolean;
  defaultValue?: unknown;
  config?: Record<string, unknown>;
}

interface RecordItem {
  id: string;
  data: Record<string, unknown>;
  createdAt?: string;
}

interface SubTableGridProps {
  childTable: {
    id: string;
    name: string;
    singularName: string;
    columns: Column[];
  };
  parentRecordId: string;
  relationColumnKey: string;
  workspaceSlug: string;
  appId: string;
}

export default function SubTableGrid({
  childTable,
  parentRecordId,
  relationColumnKey,
  workspaceSlug,
  appId,
}: SubTableGridProps) {
  const { confirm, alert } = useDialog();
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [columnFilters, setColumnFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<RecordItem | null>(null);

  // Načtení záznamů podřízené tabulky
  const fetchRecords = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/tables/${childTable.id}/records`);
      const data = await res.json();
      if (data.records) {
        // Vyfiltrujeme pouze záznamy, které mají vazbu na tento rodičovský záznam
        const linked = data.records.filter(
          (r: RecordItem) => String(r.data[relationColumnKey] || "") === String(parentRecordId)
        );
        setRecords(linked);
      }
    } catch (err) {
      console.error("Failed to fetch subtable records:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, [childTable.id, parentRecordId, relationColumnKey]);

  // Filtrování záznamů (fulltext + sloupcové filtry)
  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      if (search.trim()) {
        const q = search.toLowerCase();
        const matches = Object.values(rec.data).some((val) =>
          String(val || "").toLowerCase().includes(q)
        );
        if (!matches) return false;
      }

      for (const [colKey, filterVal] of Object.entries(columnFilters)) {
        if (!filterVal.trim()) continue;
        const cellVal = String(rec.data[colKey] || "").toLowerCase();
        if (!cellVal.includes(filterVal.toLowerCase())) {
          return false;
        }
      }

      return true;
    });
  }, [records, search, columnFilters]);

  // Stránkování
  const totalPages = Math.ceil(filteredRecords.length / pageSize) || 1;
  const paginatedRecords = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, page, pageSize]);

  // Výpočet součtů pro číselné a měnové sloupce (např. Celková cena položek faktury)
  const numericTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    childTable.columns.forEach((col) => {
      if (col.type === "CURRENCY" || col.type === "NUMBER") {
        let sum = 0;
        filteredRecords.forEach((r) => {
          const v = Number(r.data[col.key]);
          if (!isNaN(v)) sum += v;
        });
        totals[col.key] = sum;
      }
    });
    return totals;
  }, [childTable.columns, filteredRecords]);

  // Smazání záznamu
  const handleDelete = async (recordId: string) => {
    const ok = await confirm({
      title: "Smazat položku?",
      message: "Opravdu si přejete tuto položku smazat?",
      confirmText: "Smazat",
      variant: "danger",
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/records/${recordId}`, { method: "DELETE" });
      if (res.ok) {
        setRecords((prev) => prev.filter((r) => r.id !== recordId));
      } else {
        await alert("Chyba při mazání záznamu.");
      }
    } catch (err) {
      console.error(err);
      await alert("Chyba při mazání.");
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
      {/* NÁSTROJOVÁ LIŠTA (Tlačítko "+" a filtry dle screenshotu 3) */}
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Přidat {childTable.singularName.toLowerCase() || "položku"}</span>
          </button>

          <span className="text-xs text-slate-500 font-medium ml-2">
            Položek: <strong className="text-slate-800">{records.length}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Filtrovat položky..."
              className="pl-8 pr-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none w-48"
            />
          </div>
        </div>
      </div>

      {/* TABULKA PODŘÍZENÝCH ZÁZNAMŮ */}
      <div className="flex-1 overflow-auto min-h-[220px]">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-48 gap-2 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            <span className="text-xs">Načítám položky...</span>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-2 text-slate-400 text-center p-4">
            <p className="text-xs">Zatím zde nejsou žádné položky.</p>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="text-xs text-blue-600 hover:underline font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Přidat první {childTable.singularName.toLowerCase() || "položku"}</span>
            </button>
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-slate-100 text-slate-700 sticky top-0 z-10 border-b border-slate-200">
              <tr>
                <th className="py-2 px-3 font-bold w-10 text-center text-[10px] text-slate-400">#</th>
                {childTable.columns
                  .filter((col) => col.key !== relationColumnKey) // skryjeme sloupec s vazbou zpět na rodiče
                  .map((col) => (
                    <th
                      key={col.id}
                      className="py-2 px-3 font-semibold text-slate-800 border-r border-slate-200 last:border-r-0 whitespace-nowrap"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>{col.label}</span>
                        {col.isPrimary && (
                          <span className="text-[9px] font-normal bg-blue-100 text-blue-700 px-1 rounded">
                            Primární
                          </span>
                        )}
                      </div>
                    </th>
                  ))}
                <th className="py-2 px-3 font-semibold text-right text-slate-700 w-20">Akce</th>
              </tr>

              {/* Řádkový filtr pod hlavičkou sloupců */}
              <tr className="bg-white border-b border-slate-200">
                <td className="py-1 px-2 text-center text-slate-300">
                  <Filter className="w-3 h-3 mx-auto" />
                </td>
                {childTable.columns
                  .filter((col) => col.key !== relationColumnKey)
                  .map((col) => (
                    <td key={`sub-filter-${col.id}`} className="py-1 px-2 border-r border-slate-200 last:border-r-0">
                      <input
                        type="text"
                        value={columnFilters[col.key] || ""}
                        onChange={(e) => {
                          setColumnFilters((prev) => ({
                            ...prev,
                            [col.key]: e.target.value,
                          }));
                          setPage(1);
                        }}
                        placeholder="Filtr"
                        className="w-full text-[10px] px-1.5 py-0.5 bg-slate-50 border border-slate-200 rounded focus:bg-white focus:outline-none"
                      />
                    </td>
                  ))}
                <td className="py-1 px-2 bg-white"></td>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {paginatedRecords.map((rec, idx) => (
                <tr key={rec.id} className="hover:bg-blue-50/40 transition-colors group">
                  <td className="py-2 px-3 text-center text-slate-400 text-[11px] font-mono">
                    {(page - 1) * pageSize + idx + 1}
                  </td>
                  {childTable.columns
                    .filter((col) => col.key !== relationColumnKey)
                    .map((col) => {
                      const val = rec.data[col.key];
                      const isNumber = col.type === "NUMBER" || col.type === "CURRENCY";

                      return (
                        <td
                          key={col.id}
                          className={`py-2 px-3 border-r border-slate-100 last:border-r-0 truncate max-w-[200px] ${
                            isNumber ? "text-right font-mono" : ""
                          }`}
                        >
                          {val !== undefined && val !== null && String(val) !== "" ? (
                            col.type === "CURRENCY" ? (
                              `${Number(val).toLocaleString("cs-CZ")} Kč`
                            ) : col.type === "CHECKBOX" ? (
                              val ? "Ano" : "Ne"
                            ) : (
                              String(val)
                            )
                          ) : (
                            <span className="text-slate-300 text-[10px] italic">—</span>
                          )}
                        </td>
                      );
                    })}
                  <td className="py-1.5 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleDelete(rec.id)}
                      title="Smazat položku"
                      className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>

            {/* SOUČTOVÝ ŘÁDEK (Patička tabulky s mezisoučtem) */}
            {filteredRecords.length > 0 && Object.keys(numericTotals).length > 0 && (
              <tfoot className="bg-slate-50/90 font-bold text-slate-900 border-t-2 border-slate-300">
                <tr>
                  <td className="py-2 px-3 text-center text-slate-500 text-[11px]">∑</td>
                  {childTable.columns
                    .filter((col) => col.key !== relationColumnKey)
                    .map((col) => {
                      const total = numericTotals[col.key];
                      return (
                        <td
                          key={`total-${col.id}`}
                          className={`py-2 px-3 border-r border-slate-200 last:border-r-0 text-[11px] ${
                            total !== undefined ? "text-right font-mono text-blue-700 font-bold" : ""
                          }`}
                        >
                          {total !== undefined
                            ? col.type === "CURRENCY"
                              ? `${total.toLocaleString("cs-CZ")} Kč`
                              : total.toLocaleString("cs-CZ")
                            : ""}
                        </td>
                      );
                    })}
                  <td></td>
                </tr>
              </tfoot>
            )}
          </table>
        )}
      </div>

      {/* PATIČKA STRÁNKOVÁNÍ */}
      <div className="px-4 py-2 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500 shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="p-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40"
          >
            <ChevronLeft className="w-3 h-3" />
          </button>
          <span>
            Strana {page} z {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="p-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40"
          >
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>

        <span>Zobrazeno {filteredRecords.length} záznamů</span>
      </div>

      {/* Modál pro přidání nové podřízené položky (s automaticky předvyplněnou vazbou na rodiče) */}
      {showAddModal && (
        <QuickRecordModal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          tableId={childTable.id}
          tableName={childTable.singularName || childTable.name}
          columns={childTable.columns.filter((c) => c.key !== relationColumnKey)}
          initialData={{ [relationColumnKey]: parentRecordId }}
          onSuccess={(newRec) => {
            setRecords((prev) => [newRec, ...prev]);
            setShowAddModal(false);
          }}
        />
      )}
    </div>
  );
}
