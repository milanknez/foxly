"use client";

import React, { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Pencil,
  Plus,
  X,
  Zap,
  GripVertical,
  Sliders,
} from "lucide-react";
import { MetricWidget } from "@/components/widgets/widget-config-modal";
import { WidgetLayoutModal } from "@/components/widgets/widget-layout-modal";
import { applyWidgetFilter, getWidgetFilterRules } from "@/components/widgets/widget-filter";

interface Column {
  id: string;
  key: string;
  label?: string;
  type: string;
}

interface TableWidgetsBarProps {
  widgets: MetricWidget[];
  isWidgetsCollapsed: boolean;
  activeWidgetFilterId?: string | null;
  columns: Column[];
  records: any[];
  onWidgetClick: (w: MetricWidget) => void;
  onMoveWidget: (index: number, direction: "left" | "right") => void;
  onReorderWidgets?: (newWidgets: MetricWidget[]) => void;
  onEditWidget: (w: MetricWidget) => void;
  onDeleteWidget: (widgetId: string) => void;
  onAddWidget: () => void;
  onCollapse: () => void;
  onToast: (msg: string, type?: "success" | "error" | "info") => void;
}

export function TableWidgetsBar({
  widgets,
  isWidgetsCollapsed,
  activeWidgetFilterId = null,
  columns,
  records,
  onWidgetClick,
  onMoveWidget,
  onReorderWidgets,
  onEditWidget,
  onDeleteWidget,
  onAddWidget,
  onCollapse,
  onToast,
}: TableWidgetsBarProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [showLayoutModal, setShowLayoutModal] = useState(false);

  if (isWidgetsCollapsed) return null;

  const getWidgetData = (widget: MetricWidget) => {
    if (widget.type === "HTML_SNIPPET" || widget.type === "QUICK_ACTION") {
      return { formatted: "", rawNumber: 0, isCurrency: false };
    }
    const filtered = applyWidgetFilter(records, widget);

    if (widget.aggregation === "COUNT") {
      return {
        formatted: String(filtered.length),
        rawNumber: filtered.length,
        isCurrency: false,
      };
    }

    if (!widget.targetColumnKey) return { formatted: "0", rawNumber: 0, isCurrency: false };
    const col = columns.find((c) => c.key === widget.targetColumnKey);
    const isCurrency = col?.type === "CURRENCY";

    const numbers = filtered
      .map((r) => Number(r.data?.[widget.targetColumnKey!]))
      .filter((n) => !isNaN(n));

    if (numbers.length === 0) {
      return { formatted: "0", rawNumber: 0, isCurrency };
    }

    let val = 0;
    if (widget.aggregation === "SUM") {
      val = numbers.reduce((a, b) => a + b, 0);
    } else if (widget.aggregation === "AVG") {
      val = Math.round(numbers.reduce((a, b) => a + b, 0) / numbers.length);
    } else if (widget.aggregation === "MIN") {
      val = Math.min(...numbers);
    } else if (widget.aggregation === "MAX") {
      val = Math.max(...numbers);
    }

    return {
      formatted: isCurrency ? `${val.toLocaleString("cs-CZ")} Kč` : val.toLocaleString("cs-CZ"),
      rawNumber: val,
      isCurrency,
    };
  };

  // Drag & drop události pro rychlé přetažení karet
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
    if (onReorderWidgets) {
      onReorderWidgets(updated);
    } else {
      // Fallback
      const direction = targetIndex < draggedIndex ? "left" : "right";
      onMoveWidget(draggedIndex, direction);
    }
    setDraggedIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  return (
    <>
      <div className="px-2 sm:px-6 pt-4 pb-2 flex items-center gap-4 shrink-0 flex-wrap overflow-x-auto transition-all animate-in fade-in">
        {widgets.map((w, idx) => {
          const widgetRules = getWidgetFilterRules(w);
          const primaryFilter = widgetRules[0];
          const isFilterActive = activeWidgetFilterId === w.id;
          const ruleCountLabel = `${widgetRules.length} ${
            widgetRules.length >= 5 ? "podmínek" : widgetRules.length >= 2 ? "podmínky" : "podmínka"
          }`;
          const operatorLabel =
            primaryFilter?.operator === "EQUALS"
              ? "="
              : primaryFilter?.operator === "NOT_EQUALS"
                ? "≠"
                : primaryFilter?.operator === "NOT_CONTAINS"
                  ? "neobsahuje"
                  : "obsahuje";
          const filterSummary =
            widgetRules.length > 1
              ? `${ruleCountLabel} • ${w.filterLogic === "OR" ? "NEBO" : "A"}`
              : primaryFilter
                ? `${primaryFilter.columnKey}: ${operatorLabel} ${primaryFilter.value}`
                : "";

          const isOutline = w.styleVariant === "OUTLINE";
          const widgetData = getWidgetData(w);
          const hasGoal = Boolean(w.targetGoal && w.targetGoal > 0 && w.type === "METRIC");
          const progressPercent = hasGoal
            ? Math.min(100, Math.max(0, Math.round(((widgetData.rawNumber ?? 0) / w.targetGoal!) * 100)))
            : 0;

          const widthClass =
            w.width === "HALF"
              ? "w-28 min-w-[96px]"
              : w.width === "WIDE"
                ? "w-96 min-w-[320px] max-w-full"
                : w.width === "FULL"
                  ? "flex-1 min-w-[320px]"
                  : "w-56";

          const heightClass = hasGoal ? "h-[104px]" : "h-[92px]";
          const isDragging = draggedIndex === idx;
          const isOver = dragOverIndex === idx;

          return (
            <div
              key={w.id}
              draggable
              onDragStart={(e) => handleDragStart(e, idx)}
              onDragOver={(e) => handleDragOver(e, idx)}
              onDrop={(e) => handleDrop(e, idx)}
              onDragEnd={handleDragEnd}
              onClick={() => w.type === "METRIC" && onWidgetClick(w)}
              title={
                primaryFilter
                  ? `Kliknutím filtrujete ${primaryFilter.columnKey} ${operatorLabel} "${primaryFilter.value}"${
                      widgetRules.length > 1
                        ? ` (${ruleCountLabel}, ${w.filterLogic === "OR" ? "NEBO" : "A"})`
                        : ""
                    } (opětovným kliknutím filtr zrušíte). Přetažením myší změníte pořadí.`
                  : "Přetažením myší změníte pořadí karty."
              }
              className={`group relative ${widthClass} ${heightClass} rounded-xl p-3 flex flex-col justify-between shadow-xs transition-all select-none ${
                w.type === "METRIC" ? "cursor-pointer" : ""
              } ${
                isOutline
                  ? "bg-white border-2 border-slate-200/90 text-slate-800 hover:border-slate-300"
                  : "text-white shadow-xs"
              } ${isFilterActive ? "ring-2 ring-offset-2 ring-slate-800 scale-[1.02]" : ""} ${
                isDragging
                  ? "opacity-30 border-2 border-dashed border-blue-500 scale-95"
                  : isOver
                  ? "ring-2 ring-blue-500 ring-offset-2 scale-105"
                  : "hover:scale-[1.01]"
              }`}
              style={{
                backgroundColor: isOutline ? "#ffffff" : w.color,
                borderLeft: isOutline ? `5px solid ${w.color}` : undefined,
              }}
            >
              {/* Horní řádek widgetu */}
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1 min-w-0">
                  <div
                    className={`cursor-grab active:cursor-grabbing p-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity ${
                      isOutline ? "text-slate-400 hover:text-slate-700" : "text-white/70 hover:text-white"
                    }`}
                    title="Přetáhněte kartu pro změnu pořadí"
                  >
                    <GripVertical className="w-3.5 h-3.5" />
                  </div>
                  <span
                    className={`text-[11px] font-bold tracking-wider uppercase truncate ${
                      isOutline ? "text-slate-600" : "opacity-90"
                    }`}
                  >
                    {w.title}
                  </span>
                  {w.trendText && (
                    <span
                      className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold shrink-0 ${
                        isOutline
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-white/25 text-white"
                      }`}
                    >
                      {w.trendText}
                    </span>
                  )}
                  <span
                    className={`font-mono text-[10px] px-1 py-0.5 rounded shrink-0 ${
                      isOutline
                        ? "bg-slate-100 text-slate-600"
                        : "opacity-75 bg-black/15 text-white"
                    }`}
                  >
                    {w.type === "HTML_SNIPPET"
                      ? "</>"
                      : w.type === "QUICK_ACTION"
                        ? "⚡"
                        : w.aggregation === "COUNT"
                          ? "#"
                          : w.aggregation === "SUM"
                            ? "Σ"
                            : w.aggregation === "AVG"
                              ? "x̄"
                              : w.aggregation === "MIN"
                                ? "min"
                                : "max"}
                  </span>
                </div>

                {/* Tlačítka akcí */}
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMoveWidget(idx, "left");
                      }}
                      title="Posunout doleva"
                      className={`p-1 rounded transition-colors cursor-pointer ${
                        isOutline
                          ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                          : "bg-black/20 hover:bg-black/40 text-white"
                      }`}
                    >
                      <ChevronLeft className="w-3 h-3" />
                    </button>
                  )}
                  {idx < widgets.length - 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMoveWidget(idx, "right");
                      }}
                      title="Posunout doprava"
                      className={`p-1 rounded transition-colors cursor-pointer ${
                        isOutline
                          ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                          : "bg-black/20 hover:bg-black/40 text-white"
                      }`}
                    >
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditWidget(w);
                    }}
                    title="Upravit widget"
                    className={`p-1 rounded transition-colors cursor-pointer ${
                      isOutline
                        ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                        : "bg-black/20 hover:bg-black/40 text-white"
                    }`}
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm(`Opravdu smazat widget "${w.title}"?`)) {
                        onDeleteWidget(w.id);
                      }
                    }}
                    title="Smazat widget"
                    className={`p-1 rounded transition-colors cursor-pointer ${
                      isOutline
                        ? "bg-red-50 hover:bg-red-100 text-red-600"
                        : "bg-black/20 hover:bg-red-600/80 text-white"
                    }`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Obsah karty */}
              {w.type === "HTML_SNIPPET" ? (
                <div
                  className={`flex-1 overflow-y-auto text-[11px] py-0.5 leading-tight scrollbar-thin ${
                    isOutline ? "text-slate-700" : "text-white/95"
                  }`}
                >
                  <div
                    dangerouslySetInnerHTML={{
                      __html: w.htmlContent || "<span class='italic opacity-70'>Text / HTML kód</span>",
                    }}
                  />
                </div>
              ) : w.type === "QUICK_ACTION" ? (
                <div className="flex-1 flex items-center justify-center py-1">
                  <a
                    href={w.actionUrl || "#"}
                    target={w.actionUrl?.startsWith("http") ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      if (!w.actionUrl || !w.actionUrl.startsWith("http")) {
                        e.preventDefault();
                        onToast(`Rychlá akce "${w.title}" byla aktivována!`, "success");
                      }
                    }}
                    className={`px-3.5 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all shadow-2xs hover:scale-105 ${
                      isOutline
                        ? "bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200"
                        : "bg-white/20 hover:bg-white/30 text-white"
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>{w.actionLabel || "Spustit akci"}</span>
                    {w.actionUrl?.startsWith("http") && <ExternalLink className="w-3 h-3 opacity-70" />}
                  </a>
                </div>
              ) : (
                <div>
                  <div
                    className={`text-2xl font-light tracking-tight text-center truncate ${
                      isOutline ? "text-slate-900 font-semibold" : "text-white"
                    }`}
                  >
                    {widgetData.formatted}
                  </div>
                  {hasGoal && (
                    <div className="space-y-0.5 mt-1">
                      <div
                        className={`w-full h-1.5 rounded-full overflow-hidden ${
                          isOutline ? "bg-slate-200" : "bg-black/20"
                        }`}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${progressPercent}%`,
                            backgroundColor: isOutline ? w.color : "#ffffff",
                          }}
                        />
                      </div>
                      <div
                        className={`flex justify-between items-center text-[9px] ${
                          isOutline ? "text-slate-500" : "opacity-80 text-white"
                        }`}
                      >
                        <span>Cíl: {w.targetGoal?.toLocaleString("cs-CZ")}</span>
                        <span className="font-bold">{progressPercent}%</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Spodní řádek */}
              {primaryFilter ? (
                <div
                  className={`text-[10px] truncate flex items-center justify-between gap-1 ${
                    isOutline ? "text-slate-500" : "opacity-80 text-white"
                  }`}
                >
                  <span className="truncate" title={filterSummary}>
                    {filterSummary}
                  </span>
                  {isFilterActive && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onWidgetClick(w);
                      }}
                      className={`ml-1 px-1.5 py-0.5 rounded text-[9px] font-bold flex items-center gap-1 cursor-pointer transition-all shrink-0 ${
                        isOutline
                          ? "bg-slate-900 text-white hover:bg-slate-800"
                          : "bg-white/30 text-white hover:bg-white/50"
                      }`}
                      title="Kliknutím zrušíte filtr"
                    >
                      ✕ Zrušit filtr
                    </button>
                  )}
                </div>
              ) : (
                <div
                  className={`text-[10px] truncate ${
                    isOutline ? "text-slate-400" : "opacity-60 text-white"
                  }`}
                >
                  {w.type === "HTML_SNIPPET"
                    ? "Informační banner"
                    : w.type === "QUICK_ACTION"
                      ? w.actionUrl ? "Externí odkaz / akce" : "Lokální akce"
                      : w.aggregation === "COUNT"
                        ? "Všechny řádky"
                        : w.targetColumnKey || ""}
                </div>
              )}
            </div>
          );
        })}

        {/* Tlačítko "+ Přidat widget" */}
        <button
          type="button"
          onClick={onAddWidget}
          className="h-[92px] min-w-[120px] px-3.5 rounded-xl border-2 border-dashed border-slate-300 hover:border-[#1e60f0] bg-white/60 hover:bg-white text-slate-500 hover:text-[#1e60f0] flex flex-col items-center justify-center gap-1.5 transition-all shadow-xs group cursor-pointer"
          title="Přidat nový widget (metrika, HTML, akce)"
        >
          <div className="w-6 h-6 rounded-full bg-slate-100 group-hover:bg-blue-50 flex items-center justify-center transition-colors">
            <Plus className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#1e60f0]" />
          </div>
          <span className="text-[11px] font-semibold">Přidat widget</span>
        </button>

        {/* Tlačítko "Rozvržení & Drag & Drop studio" */}
        <button
          type="button"
          onClick={() => setShowLayoutModal(true)}
          className="h-[92px] min-w-[110px] px-3.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 flex flex-col items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
          title="Vizuální návrhář rozvržení widgetů (šířky, pořadí a styl)"
        >
          <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
            <Sliders className="w-3.5 h-3.5" />
          </div>
          <span className="text-[11px] font-semibold">Rozvržení</span>
        </button>

        {/* Tlačítko sbalení widgetů */}
        <button
          type="button"
          onClick={onCollapse}
          title="Sbalit lištu widgetů pro maximální výšku tabulky"
          className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer self-center"
        >
          <ChevronUp className="w-4 h-4" />
        </button>
      </div>

      {/* Vizuální správce rozvržení */}
      {showLayoutModal && (
        <WidgetLayoutModal
          isOpen={showLayoutModal}
          onClose={() => setShowLayoutModal(false)}
          widgets={widgets}
          columns={columns}
          records={records}
          onSave={(newWidgets) => {
            if (onReorderWidgets) {
              onReorderWidgets(newWidgets);
            }
            onToast("Rozvržení widgetů bylo úspěšně uloženo!", "success");
          }}
          onAddNewWidget={() => {
            setShowLayoutModal(false);
            onAddWidget();
          }}
          onEditWidget={(w) => {
            setShowLayoutModal(false);
            onEditWidget(w);
          }}
        />
      )}
    </>
  );
}
