"use client";

import React, { useState } from "react";
import {
  X,
  GripVertical,
  Sliders,
  Plus,
  Trash2,
  Check,
  Eye,
  EyeOff,
  Palette,
  Target,
  Sparkles,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { MetricWidget } from "./widget-config-modal";

interface Column {
  id: string;
  key: string;
  label?: string;
  type: string;
}

interface WidgetLayoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  widgets: MetricWidget[];
  columns: Column[];
  records: any[];
  onSave: (newWidgets: MetricWidget[]) => void;
  onAddNewWidget: () => void;
  onEditWidget: (w: MetricWidget) => void;
}

const PALETTE = [
  "#1e60f0", // modrá
  "#00c0f3", // azurová
  "#10b981", // smaragdová
  "#f59e0b", // jantarová
  "#ef4444", // červená
  "#8b5cf6", // fialová
  "#334155", // břidlicová
];

export function WidgetLayoutModal({
  isOpen,
  onClose,
  widgets: initialWidgets,
  columns,
  records,
  onSave,
  onAddNewWidget,
  onEditWidget,
}: WidgetLayoutModalProps) {
  const [widgets, setWidgets] = useState<MetricWidget[]>(initialWidgets);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"layout" | "preview">("layout");

  if (!isOpen) return null;

  // Spočítání hodnoty widgetu pro živý náhled
  const calculateValue = (w: MetricWidget) => {
    if (w.type === "HTML_SNIPPET" || w.type === "QUICK_ACTION") {
      return w.type === "QUICK_ACTION" ? (w.actionLabel || "Spustit akci") : "HTML Blok";
    }
    let filtered = records;
    if (w.filterColumnKey && w.filterValue) {
      filtered = records.filter((r) => {
        const val = String(r.data?.[w.filterColumnKey!] ?? "").toLowerCase();
        return val.includes(w.filterValue!.toLowerCase());
      });
    }
    if (w.aggregation === "COUNT") {
      return `${filtered.length} záznamů`;
    }
    if (!w.targetColumnKey) return "0";
    const col = columns.find((c) => c.key === w.targetColumnKey);
    const isCurrency = col?.type === "CURRENCY";
    const numbers = filtered
      .map((r) => Number(r.data?.[w.targetColumnKey!]))
      .filter((n) => !isNaN(n));
    if (numbers.length === 0) return isCurrency ? "0 Kč" : "0";
    let val = 0;
    if (w.aggregation === "SUM") val = numbers.reduce((a, b) => a + b, 0);
    else if (w.aggregation === "AVG") val = Math.round(numbers.reduce((a, b) => a + b, 0) / numbers.length);
    else if (w.aggregation === "MIN") val = Math.min(...numbers);
    else if (w.aggregation === "MAX") val = Math.max(...numbers);
    return isCurrency ? `${val.toLocaleString("cs-CZ")} Kč` : val.toLocaleString("cs-CZ");
  };

  // Drag & drop logika
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(index));
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    setDragOverIndex(null);
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null);
      return;
    }
    const updated = [...widgets];
    const [moved] = updated.splice(draggedIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setWidgets(updated);
    setDraggedIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  // Změna šířky widgetu
  const handleSetWidth = (index: number, width: "NORMAL" | "WIDE" | "FULL") => {
    const updated = [...widgets];
    updated[index] = { ...updated[index], width };
    setWidgets(updated);
  };

  // Změna stylu widgetu
  const handleSetStyle = (index: number, styleVariant: "SOLID" | "OUTLINE") => {
    const updated = [...widgets];
    updated[index] = { ...updated[index], styleVariant };
    setWidgets(updated);
  };

  // Změna barvy widgetu
  const handleSetColor = (index: number, color: string) => {
    const updated = [...widgets];
    updated[index] = { ...updated[index], color };
    setWidgets(updated);
  };

  // Smazání widgetu
  const handleDelete = (index: number) => {
    const updated = widgets.filter((_, i) => i !== index);
    setWidgets(updated);
  };

  const handleApply = () => {
    onSave(widgets);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in zoom-in-95">
        {/* Hlavička modálu */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                Vizuální návrhář widgetů & rozvržení
              </h3>
              <p className="text-xs text-slate-500">
                Přetahujte karty myší (Drag & Drop), měňte jejich šířku a upravujte vizuální styl.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-200/70 p-0.5 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setActiveTab("layout")}
                className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                  activeTab === "layout"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Rozvržení & Pořadí
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("preview")}
                className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                  activeTab === "preview"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Živý náhled ({widgets.length})
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Hlavní obsah */}
        <div className="p-6 overflow-y-auto flex-1 text-xs space-y-4">
          {widgets.length === 0 ? (
            <div className="text-center py-12 space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                <Sliders className="w-6 h-6" />
              </div>
              <p className="text-slate-500 text-xs">V liště zatím nejsou žádné widgety.</p>
              <button
                type="button"
                onClick={onAddNewWidget}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" /> Vytvořit první widget
              </button>
            </div>
          ) : activeTab === "layout" ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-slate-500 text-[11px] pb-1 border-b border-slate-100">
                <span>Přetažením úchytu ⠿ změníte pořadí widgetů v liště tabulky:</span>
                <span className="font-semibold text-slate-700">Celkem {widgets.length} položek</span>
              </div>

              {widgets.map((w, idx) => {
                const isDragging = draggedIndex === idx;
                const isOver = dragOverIndex === idx;
                const isOutline = w.styleVariant === "OUTLINE";
                const widthLabel =
                  w.width === "WIDE" ? "Široká (384px)" : w.width === "FULL" ? "Flexibilní (100%)" : "Standard (224px)";

                return (
                  <div
                    key={w.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, idx)}
                    onDragOver={(e) => handleDragOver(e, idx)}
                    onDrop={(e) => handleDrop(e, idx)}
                    onDragEnd={handleDragEnd}
                    className={`p-3.5 rounded-xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                      isDragging
                        ? "opacity-30 border-blue-500 border-dashed bg-blue-50/50 scale-[0.98]"
                        : isOver
                        ? "border-blue-500 bg-blue-50/40 ring-2 ring-blue-500/20"
                        : "border-slate-200 bg-white hover:border-slate-300 shadow-2xs"
                    }`}
                  >
                    {/* Levá část: Úchyt + Název + Barva + Typ */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-slate-700 p-1 rounded hover:bg-slate-100 transition-colors"
                        title="Přetáhněte pro změnu pořadí"
                      >
                        <GripVertical className="w-5 h-5" />
                      </div>

                      <div
                        className="w-4 h-8 rounded-md shrink-0 shadow-2xs"
                        style={{ backgroundColor: w.color }}
                      />

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 truncate text-xs">{w.title}</span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-600 font-mono font-semibold">
                            {w.type === "HTML_SNIPPET"
                              ? "HTML"
                              : w.type === "QUICK_ACTION"
                              ? "Akce"
                              : w.aggregation || "METRIC"}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          Aktuální hodnota: <strong className="text-slate-800">{calculateValue(w)}</strong>
                          {w.targetGoal && ` • Cíl: ${w.targetGoal.toLocaleString("cs-CZ")}`}
                        </div>
                      </div>
                    </div>

                    {/* Střední část: Volba šířky a stylu */}
                    <div className="flex items-center gap-2 self-end sm:self-center flex-wrap">
                      {/* Přepínač šířky */}
                      <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-[11px]">
                        <button
                          type="button"
                          onClick={() => handleSetWidth(idx, "NORMAL")}
                          className={`px-2 py-1 rounded font-medium transition-colors cursor-pointer ${
                            !w.width || w.width === "NORMAL"
                              ? "bg-white text-slate-900 font-bold shadow-2xs"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          Standard
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSetWidth(idx, "WIDE")}
                          className={`px-2 py-1 rounded font-medium transition-colors cursor-pointer ${
                            w.width === "WIDE"
                              ? "bg-white text-slate-900 font-bold shadow-2xs"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          Široká
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSetWidth(idx, "FULL")}
                          className={`px-2 py-1 rounded font-medium transition-colors cursor-pointer ${
                            w.width === "FULL"
                              ? "bg-white text-slate-900 font-bold shadow-2xs"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          Plná šířka
                        </button>
                      </div>

                      {/* Přepínač stylu Solid vs Outline */}
                      <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-[11px]">
                        <button
                          type="button"
                          onClick={() => handleSetStyle(idx, "SOLID")}
                          className={`px-2 py-1 rounded font-medium transition-colors cursor-pointer ${
                            !w.styleVariant || w.styleVariant === "SOLID"
                              ? "bg-white text-slate-900 font-bold shadow-2xs"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          Solid
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSetStyle(idx, "OUTLINE")}
                          className={`px-2 py-1 rounded font-medium transition-colors cursor-pointer ${
                            w.styleVariant === "OUTLINE"
                              ? "bg-white text-slate-900 font-bold shadow-2xs"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          Outline
                        </button>
                      </div>

                      {/* Výběr barvy */}
                      <div className="flex items-center gap-1 pl-1">
                        {PALETTE.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => handleSetColor(idx, c)}
                            className={`w-5 h-5 rounded-full transition-transform cursor-pointer ${
                              w.color === c ? "ring-2 ring-offset-1 ring-blue-500 scale-110" : "hover:scale-105"
                            }`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>

                      {/* Tlačítka úprav a smazání */}
                      <div className="flex items-center gap-1 pl-2 border-l border-slate-200">
                        <button
                          type="button"
                          onClick={() => onEditWidget(w)}
                          title="Detailní konfigurace widgetu"
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold cursor-pointer"
                        >
                          Nastavit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(idx)}
                          title="Smazat widget z lišty"
                          className="p-1 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Živý náhled lišty */
            <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                Živý náhled lišty widgetů (přesně jak se zobrazí nad tabulkou)
              </div>
              <div className="flex items-center gap-3 overflow-x-auto p-2 pb-3">
                {widgets.map((w) => {
                  const isOutline = w.styleVariant === "OUTLINE";
                  const widthClass =
                    w.width === "WIDE" ? "w-80 shrink-0" : w.width === "FULL" ? "flex-1 min-w-[280px]" : "w-52 shrink-0";
                  const val = calculateValue(w);

                  return (
                    <div
                      key={`preview-${w.id}`}
                      className={`${widthClass} h-24 rounded-xl p-3 flex flex-col justify-between shadow-xs ${
                        isOutline
                          ? "bg-white border-2 border-slate-200 text-slate-800"
                          : "text-white shadow-xs"
                      }`}
                      style={{
                        backgroundColor: isOutline ? "#ffffff" : w.color,
                        borderLeft: isOutline ? `5px solid ${w.color}` : undefined,
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[11px] uppercase truncate opacity-90">{w.title}</span>
                        <span className="text-[10px] font-mono opacity-70">
                          {w.aggregation || w.type}
                        </span>
                      </div>
                      <div className="text-xl font-bold truncate text-center my-auto">
                        {val}
                      </div>
                      <div className="text-[10px] opacity-75 truncate">
                        {w.filterColumnKey ? `Filtr: ${w.filterValue}` : "Celá tabulka"}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Patička modálu */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
          <button
            type="button"
            onClick={onAddNewWidget}
            className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-blue-600" />
            <span>Přidat další widget</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              Zrušit
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Použít a uložit rozvržení</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
