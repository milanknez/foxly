"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  X,
  Search,
  Plus,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Check,
  Link2,
} from "lucide-react";
import QuickRecordModal from "./quick-record-modal";

interface Column {
  id: string;
  key: string;
  label: string;
  type: string;
  isPrimary?: boolean;
}

interface RecordItem {
  id: string;
  data: Record<string, unknown>;
  createdAt?: string;
}

interface TableData {
  id: string;
  name: string;
  singularName: string;
  columns: Column[];
}

interface RelationPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetTableId: string;
  displayColumnKey?: string;
  selectedId?: string | null;
  allowCreateNew?: boolean;
  onSelect: (recordId: string, displayLabel: string, recordData: Record<string, unknown>) => void;
}

export default function RelationPickerModal({
  isOpen,
  onClose,
  targetTableId,
  displayColumnKey,
  selectedId,
  allowCreateNew = true,
  onSelect,
}: RelationPickerModalProps) {
  const [table, setTable] = useState<TableData | null>(null);
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Vyhledávání a filtry (dle screenshotu 2)
  const [globalSearch, setGlobalSearch] = useState("");
  const [columnFilters, setColumnFilters] = useState<Record<string, string>>({});

  // Stránkování (dle screenshotu 2)
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Rychlé vytvoření nového záznamu přes tlačítko "+"
  const [showQuickCreate, setShowQuickCreate] = useState(false);

  // Načtení dat cílové tabulky
  useEffect(() => {
    if (!isOpen || !targetTableId) return;

    let isMounted = true;
    setLoading(true);
    setError(null);

    Promise.all([
      fetch(`/api/tables/${targetTableId}`).then((r) => r.json()),
      fetch(`/api/tables/${targetTableId}/records`).then((r) => r.json()),
    ])
      .then(([tableRes, recordsRes]) => {
        if (!isMounted) return;
        if (tableRes.error) {
          setError(tableRes.error);
        } else {
          setTable(tableRes.table);
        }
        if (recordsRes.records) {
          setRecords(recordsRes.records);
        }
      })
      .catch((err) => {
        if (isMounted) {
          console.error("Failed to load relation table:", err);
          setError("Chyba při načítání dat cílové tabulky.");
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, targetTableId]);

  // Určení primárního / zobrazovacího sloupce
  const effectiveDisplayCol = useMemo(() => {
    if (!table || !table.columns.length) return null;
    if (displayColumnKey) {
      const found = table.columns.find((c) => c.key === displayColumnKey);
      if (found) return found;
    }
    return table.columns.find((c) => c.isPrimary) || table.columns[0];
  }, [table, displayColumnKey]);

  // Pomocná funkce pro získání popisku záznamu
  const getRecordLabel = (rec: RecordItem) => {
    if (!rec) return "";
    if (effectiveDisplayCol && rec.data[effectiveDisplayCol.key]) {
      return String(rec.data[effectiveDisplayCol.key]);
    }
    // Fallback na první neprázdnou textovou hodnotu
    const val = Object.values(rec.data).find((v) => typeof v === "string" && v.trim() !== "");
    return val ? String(val) : `Záznam #${rec.id.slice(0, 6)}`;
  };

  // Filtrování záznamů
  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      // Globální fulltext vyhledávání
      if (globalSearch.trim()) {
        const query = globalSearch.toLowerCase();
        const matchesGlobal = Object.values(rec.data).some((val) =>
          String(val || "").toLowerCase().includes(query)
        );
        if (!matchesGlobal) return false;
      }

      // Sloupcové filtry (řádek pod hlavičkou)
      for (const [colKey, filterVal] of Object.entries(columnFilters)) {
        if (!filterVal.trim()) continue;
        const cellVal = String(rec.data[colKey] || "").toLowerCase();
        if (!cellVal.includes(filterVal.toLowerCase())) {
          return false;
        }
      }

      return true;
    });
  }, [records, globalSearch, columnFilters]);

  // Stránkovaná data
  const totalPages = Math.ceil(filteredRecords.length / pageSize) || 1;
  const paginatedRecords = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, page, pageSize]);

  if (!isOpen) return null;

  const handleSelectRecord = (rec: RecordItem) => {
    const label = getRecordLabel(rec);
    onSelect(rec.id, label, rec.data);
    onClose();
  };

  const handleNewRecordCreated = (newRec: { id: string; data: Record<string, unknown> }) => {
    setRecords((prev) => [newRec, ...prev]);
    const label = effectiveDisplayCol && newRec.data[effectiveDisplayCol.key]
      ? String(newRec.data[effectiveDisplayCol.key])
      : getRecordLabel(newRec);
    onSelect(newRec.id, label, newRec.data);
    setShowQuickCreate(false);
    onClose();
  };

  return (
    <>
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-55 flex items-center justify-center p-3 sm:p-5">
        <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl h-[82vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
          {/* HLAVIČKA VÝBĚRU */}
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50/80 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                <Link2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <span>Výběr ze seznamu: {table?.name || "Tabulka"}</span>
                  {records.length > 0 && (
                    <span className="text-[10px] font-semibold bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded-full">
                      {records.length} záznamů
                    </span>
                  )}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Vyberte záznam pro propojení nebo vyhledejte podle hodnot
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* VYHLEDÁVACÍ PANEL (dle screenshotu 2: Nahoře velké pole "Hledat...") */}
          <div className="p-3 border-b border-slate-200 bg-slate-50/40 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => {
                  setGlobalSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Hledat..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none shadow-2xs"
                autoFocus
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setGlobalSearch("");
                    setPage(1);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* TABULKA ZÁZNAMŮ (dle screenshotu 2) */}
          <div className="flex-1 overflow-auto relative">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-full gap-2 text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                <span className="text-xs">Načítám záznamy číselníku...</span>
              </div>
            ) : error ? (
              <div className="p-8 text-center text-rose-500 text-xs">
                {error}
              </div>
            ) : filteredRecords.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-slate-400 p-6 text-center">
                <p className="text-xs">
                  {records.length === 0
                    ? "V této tabulce zatím nejsou žádné záznamy."
                    : "Žádný záznam neodpovídá zadanému filtru."}
                </p>
                {allowCreateNew && (
                  <button
                    type="button"
                    onClick={() => setShowQuickCreate(true)}
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Založit nový záznam</span>
                  </button>
                )}
              </div>
            ) : (
              <table className="w-full border-collapse text-left text-xs">
                {/* 1. Hlavička sloupců */}
                <thead className="bg-slate-100 text-slate-700 sticky top-0 z-10 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 font-bold w-10 text-center text-[10px] text-slate-400">#</th>
                    {table?.columns.map((col) => (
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
                  </tr>

                  {/* 2. Řádkové filtry pod hlavičkou sloupců (dle screenshotu 2: "🔍 Filtr") */}
                  <tr className="bg-white border-b border-slate-200 shadow-2xs">
                    <td className="py-1 px-2 text-center text-slate-300">
                      <Filter className="w-3 h-3 mx-auto" />
                    </td>
                    {table?.columns.map((col) => (
                      <td key={`filter-${col.id}`} className="py-1 px-2 border-r border-slate-200 last:border-r-0">
                        <div className="relative">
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
                            className="w-full text-[11px] px-2 py-1 bg-slate-50 border border-slate-200 rounded focus:bg-white focus:border-blue-500 focus:outline-none"
                          />
                          {columnFilters[col.key] && (
                            <button
                              type="button"
                              onClick={() => {
                                setColumnFilters((prev) => {
                                  const copy = { ...prev };
                                  delete copy[col.key];
                                  return copy;
                                });
                                setPage(1);
                              }}
                              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    ))}
                  </tr>
                </thead>

                {/* 3. Tělo tabulky */}
                <tbody className="divide-y divide-slate-100">
                  {paginatedRecords.map((rec, idx) => {
                    const isSelected = selectedId === rec.id;

                    return (
                      <tr
                        key={rec.id}
                        onClick={() => handleSelectRecord(rec)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-blue-100/80 hover:bg-blue-100 text-blue-900 font-semibold"
                            : "hover:bg-blue-50/50 text-slate-800"
                        }`}
                      >
                        <td className="py-2.5 px-3 text-center text-slate-400 text-[11px] font-mono">
                          {isSelected ? (
                            <Check className="w-3.5 h-3.5 text-blue-600 mx-auto" />
                          ) : (
                            (page - 1) * pageSize + idx + 1
                          )}
                        </td>
                        {table?.columns.map((col) => {
                          const val = rec.data[col.key];
                          return (
                            <td
                              key={col.id}
                              className="py-2.5 px-3 border-r border-slate-100 last:border-r-0 truncate max-w-[200px]"
                            >
                              {val !== undefined && val !== null && String(val) !== "" ? (
                                String(val)
                              ) : (
                                <span className="text-slate-300 text-[10px] italic">—</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* PATIČKA MODÁLU: STRÁNKOVÁNÍ A TLAČÍTKO "+" (dle screenshotu 2) */}
          <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
            {/* Stránkování vlevo */}
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <span className="text-xs font-medium px-1">
                Strana <strong className="text-slate-900">{page}</strong> z {totalPages}
              </span>

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center gap-1.5 ml-2">
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                <span className="text-[11px] text-slate-500">
                  Počet řádků: {filteredRecords.length}
                </span>
              </div>
            </div>

            {/* Vpravo modré tlačítko "+" pro vytvoření nového záznamu (dle screenshotu 2) */}
            {allowCreateNew && table && (
              <button
                type="button"
                onClick={() => setShowQuickCreate(true)}
                title="Vytvořit nový záznam v tomto číselníku"
                className="w-8 h-8 rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-md hover:scale-105 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Rychlý formulář pro nový záznam */}
      {showQuickCreate && table && (
        <QuickRecordModal
          isOpen={showQuickCreate}
          onClose={() => setShowQuickCreate(false)}
          tableId={table.id}
          tableName={table.singularName || table.name}
          columns={table.columns}
          onSuccess={handleNewRecordCreated}
        />
      )}
    </>
  );
}
