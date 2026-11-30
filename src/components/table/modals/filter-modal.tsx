"use client";

import React, { useState, useEffect } from "react";
import { Filter, Plus, Trash2, Check, X, SlidersHorizontal, ArrowRight } from "lucide-react";

export type FilterOperator =
  | "EQUALS"
  | "NOT_EQUALS"
  | "CONTAINS"
  | "NOT_CONTAINS"
  | "STARTS_WITH"
  | "GREATER_THAN"
  | "LESS_THAN"
  | "IS_EMPTY"
  | "IS_NOT_EMPTY";

export interface FilterRule {
  id: string;
  fieldKey: string;
  operator: FilterOperator;
  value: string;
}

export const OPERATOR_LABELS: Record<FilterOperator, string> = {
  EQUALS: "je rovno (=)",
  NOT_EQUALS: "není rovno (≠)",
  CONTAINS: "obsahuje",
  NOT_CONTAINS: "neobsahuje",
  STARTS_WITH: "začíná na",
  GREATER_THAN: "větší než (>)",
  LESS_THAN: "menší než (<)",
  IS_EMPTY: "je prázdné",
  IS_NOT_EMPTY: "není prázdné",
};

interface ColumnItem {
  id: string;
  key: string;
  label?: string;
  name?: string;
  type: string;
  config?: Record<string, unknown>;
}

interface FilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  columns: ColumnItem[];
  rules: FilterRule[];
  onApply: (rules: FilterRule[]) => void;
}

export function FilterModal({
  isOpen,
  onClose,
  columns,
  rules: initialRules,
  onApply,
}: FilterModalProps) {
  const [rules, setRules] = useState<FilterRule[]>([]);

  useEffect(() => {
    if (isOpen) {
      setRules(
        Array.isArray(initialRules) && initialRules.length > 0
          ? JSON.parse(JSON.stringify(initialRules))
          : []
      );
    }
  }, [isOpen, initialRules]);

  if (!isOpen) return null;

  const handleAddRule = () => {
    const firstCol = columns[0]?.key || "";
    const newRule: FilterRule = {
      id: `filter-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      fieldKey: firstCol,
      operator: "NOT_EQUALS", // Častý dotaz např. stav != Jiné
      value: "",
    };
    setRules((prev) => [...prev, newRule]);
  };

  const handleRemoveRule = (id: string) => {
    setRules((prev) => prev.filter((r) => r.id !== id));
  };

  const handleUpdateRule = (id: string, updates: Partial<FilterRule>) => {
    setRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...updates } : r))
    );
  };

  const handleSave = () => {
    // Odfiltrujeme neplatná pravidla (pokud operátor vyžaduje hodnotu a je prázdná)
    const validRules = rules.filter((r) => {
      if (!r.fieldKey) return false;
      if (r.operator === "IS_EMPTY" || r.operator === "IS_NOT_EMPTY") return true;
      return r.value !== undefined && r.value !== "";
    });
    onApply(validRules);
    onClose();
  };

  const handleClearAll = () => {
    setRules([]);
    onApply([]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200 z-10 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1e60f0] border border-blue-100 flex items-center justify-center">
              <Filter className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                Pokročilé filtrování tabulky
              </h2>
              <p className="text-[11px] text-slate-500">
                Nastavte pravidla pro zobrazení řádků (např. Stav ≠ Jiné). Filtry se ukládají do pohledu.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-3">
          {rules.length === 0 ? (
            <div className="text-center py-8 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
              <Filter className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              <h3 className="text-xs font-bold text-slate-700 mb-1">
                Zatím nemáte nastavené žádné filtry
              </h3>
              <p className="text-[11px] text-slate-500 max-w-sm mx-auto mb-4">
                Můžete skrýt záznamy podle libovolné podmínky (např. sloupec se nerovná určité hodnotě).
              </p>
              <button
                type="button"
                onClick={handleAddRule}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1e60f0] text-white text-xs font-semibold hover:bg-blue-700 shadow-sm transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Přidat první pravidlo
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 px-1">
                <span>Zobrazit řádky, které splňují VŠECHNA tato pravidla:</span>
                <span className="font-mono text-slate-400">{rules.length} pravidel</span>
              </div>

              {rules.map((rule, idx) => {
                const targetCol = columns.find((c) => c.key === rule.fieldKey);
                const isSelect = targetCol?.type === "SELECT";
                const isCheckbox = targetCol?.type === "CHECKBOX";
                const options = Array.isArray(targetCol?.config?.options)
                  ? (targetCol?.config?.options as { id: string; label: string }[])
                  : [];

                const noValueNeeded =
                  rule.operator === "IS_EMPTY" || rule.operator === "IS_NOT_EMPTY";

                return (
                  <div
                    key={rule.id}
                    className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-white hover:border-blue-200 transition-colors shadow-2xs"
                  >
                    <span className="text-[10px] font-bold text-slate-400 w-4 text-center">
                      {idx + 1}.
                    </span>

                    {/* Sloupec */}
                    <div className="min-w-[140px] flex-1">
                      <select
                        value={rule.fieldKey}
                        onChange={(e) =>
                          handleUpdateRule(rule.id, {
                            fieldKey: e.target.value,
                            value: "",
                          })
                        }
                        className="w-full text-xs rounded-lg border border-slate-200 px-2 py-1.5 font-medium text-slate-700 bg-white focus:outline-none focus:ring-1 focus:ring-[#1e60f0]"
                      >
                        {columns.map((c) => (
                          <option key={c.id} value={c.key}>
                            {c.label || c.name || c.key}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Operátor */}
                    <div className="w-[140px]">
                      <select
                        value={rule.operator}
                        onChange={(e) =>
                          handleUpdateRule(rule.id, {
                            operator: e.target.value as FilterOperator,
                          })
                        }
                        className="w-full text-xs rounded-lg border border-slate-200 px-2 py-1.5 font-medium text-slate-700 bg-white focus:outline-none focus:ring-1 focus:ring-[#1e60f0]"
                      >
                        <option value="NOT_EQUALS">není rovno (≠)</option>
                        <option value="EQUALS">je rovno (=)</option>
                        <option value="CONTAINS">obsahuje</option>
                        <option value="NOT_CONTAINS">neobsahuje</option>
                        <option value="STARTS_WITH">začíná na</option>
                        <option value="GREATER_THAN">větší než (&gt;)</option>
                        <option value="LESS_THAN">menší než (&lt;)</option>
                        <option value="IS_EMPTY">je prázdné</option>
                        <option value="IS_NOT_EMPTY">není prázdné</option>
                      </select>
                    </div>

                    {/* Hodnota */}
                    <div className="min-w-[140px] flex-1">
                      {noValueNeeded ? (
                        <div className="px-2 py-1.5 text-xs text-slate-400 italic bg-slate-50 border border-slate-100 rounded-lg">
                          Hodnota není potřeba
                        </div>
                      ) : isSelect && options.length > 0 ? (
                        <select
                          value={rule.value}
                          onChange={(e) =>
                            handleUpdateRule(rule.id, { value: e.target.value })
                          }
                          className="w-full text-xs rounded-lg border border-slate-200 px-2 py-1.5 text-slate-700 bg-white focus:outline-none focus:ring-1 focus:ring-[#1e60f0]"
                        >
                          <option value="">-- Vyberte možnost --</option>
                          {options.map((opt) => (
                            <option key={opt.id} value={opt.label}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : isCheckbox ? (
                        <select
                          value={rule.value}
                          onChange={(e) =>
                            handleUpdateRule(rule.id, { value: e.target.value })
                          }
                          className="w-full text-xs rounded-lg border border-slate-200 px-2 py-1.5 text-slate-700 bg-white focus:outline-none focus:ring-1 focus:ring-[#1e60f0]"
                        >
                          <option value="">-- Vyberte stav --</option>
                          <option value="TRUE">Zaškrtnuto (Ano)</option>
                          <option value="FALSE">Nezaškrtnuto (Ne)</option>
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={rule.value}
                          onChange={(e) =>
                            handleUpdateRule(rule.id, { value: e.target.value })
                          }
                          placeholder="Zadejte hodnotu..."
                          className="w-full text-xs rounded-lg border border-slate-200 px-2.5 py-1.5 text-slate-700 bg-white focus:outline-none focus:ring-1 focus:ring-[#1e60f0]"
                        />
                      )}
                    </div>

                    {/* Smazat pravidlo */}
                    <button
                      type="button"
                      onClick={() => handleRemoveRule(rule.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Odstranit pravidlo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleAddRule}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1e60f0] hover:text-blue-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Přidat další podmínku
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3.5 bg-slate-50/50 shrink-0">
          <button
            type="button"
            onClick={handleClearAll}
            className="text-xs font-semibold text-slate-500 hover:text-rose-600 transition cursor-pointer"
          >
            Vymazat všechny filtry
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Zrušit
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1e60f0] hover:bg-[#1850cb] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:shadow cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              Použít filtry
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
