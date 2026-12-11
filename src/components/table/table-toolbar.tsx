"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import {
  X,
  Flame,
  Plus,
  Pencil,
  Copy,
  Trash2,
  RefreshCw,
  Printer,
  SlidersHorizontal,
  ListFilter,
  Code2,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Search,
  Filter,
  Upload,
  Download,
  Share2,
  Palette,
  Eye,
  EyeOff,
  HelpCircle,
  Code,
  Grid,
  Kanban,
  Calendar,
  List,
  Maximize2,
  UserCheck,
  Check,
  Loader2,
  Save,
  ScanText,
  FileSpreadsheet,
  FileText,
  Zap,
  Mail,
  Puzzle,
  MoreHorizontal,
} from "lucide-react";
import { SendEmailModal } from "./modals/send-email-modal";

interface Column {
  id: string;
  key: string;
  label?: string;
  name?: string;
  type: string;
}

export interface TableToolbarProps {
  userPermissions: {
    canCreate: boolean;
    canUpdate: boolean;
    canDelete: boolean;
    canManageSchema?: boolean;
    level?: string;
    onlyOwnRecords?: boolean;
  };
  loading: boolean;
  table: any;
  workspaceSlug: string;
  appId: string;
  columns: Column[];
  visibleColumns: Column[];
  records: any[];
  selectedRecordIds: string[];
  activeView: "GRID" | "KANBAN" | "CALENDAR";
  tableViews: any[];
  activeViewId: string;
  activeViewObj: any;
  savingView: boolean;
  activeFilterCount: number;
  showColumnFilters: boolean;
  globalSearch: string;
  isFormPublic: boolean;
  formattingRulesCount: number;
  filterRulesCount?: number;
  hiddenColumnKeys: string[];
  widgetsCount: number;
  isWidgetsCollapsed: boolean;
  automations?: any[];
  executingAutomationId?: string | null;
  totalRecordsCount: number;
  onClearSelection: () => void;
  onAddRow: () => void;
  onEditSelected: () => void;
  onBulkEdit: () => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onRefresh: () => void;
  onExecuteManualAutomation: (automation: any) => void;
  onOpenScriptEditor: () => void;
  onApplyView: (view: any) => void;
  onQuickSaveCurrentView: () => void;
  onOpenSaveViewModal: (defaultName: string, isDefault: boolean) => void;
  onDeleteView: (viewId: string, e: React.MouseEvent) => void;
  onToggleColumnFilters: () => void;
  onOpenFilterModal?: () => void;
  onSearchChange: (search: string) => void;
  onExportExcel: () => void;
  onExportCsv: () => void;
  onOpenImportModal: () => void;
  onOpenOcrModal: () => void;
  onOpenEmbedModal: () => void;
  onOpenFormattingModal: () => void;
  onToggleColumnVisibility: (colKey: string) => void;
  onToggleAllColumns: (show: boolean) => void;
  onOpenAddColumnModal: () => void;
  onOpenHelpModal: () => void;
  onToggleWidgetsCollapsed: () => void;
  onOpenWidgetModal: () => void;
  onOpenApiModal: () => void;
  onChangeViewMode: (mode: "GRID" | "KANBAN" | "CALENDAR") => void;
}

function MobileActionButton({
  icon,
  label,
  hint,
  onClick,
  disabled,
  danger,
}: {
  icon: React.ReactNode;
  label: string;
  hint?: string;
  onClick?: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-colors ${
        disabled
          ? "bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed"
          : danger
            ? "bg-white text-red-600 border-slate-200 hover:bg-red-50 hover:border-red-200 cursor-pointer"
            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 cursor-pointer"
      }`}
    >
      <span className="shrink-0">{icon}</span>
      <span className="min-w-0">
        <span className="block text-[11px] font-semibold truncate">{label}</span>
        {hint ? (
          <span className="block text-[10px] text-slate-400 truncate">{hint}</span>
        ) : null}
      </span>
    </button>
  );
}

export function TableToolbar(props: TableToolbarProps) {
  const {
    userPermissions,
    loading,
    table,
    workspaceSlug,
    appId,
    columns,
    visibleColumns,
    records,
    selectedRecordIds,
    activeView,
    tableViews,
    activeViewId,
    activeViewObj,
    savingView,
    activeFilterCount,
    showColumnFilters,
    globalSearch,
    isFormPublic,
    formattingRulesCount,
    filterRulesCount = 0,
    hiddenColumnKeys,
    widgetsCount,
    isWidgetsCollapsed,
    automations = [],
    executingAutomationId = null,
    totalRecordsCount,
    onClearSelection,
    onAddRow,
    onEditSelected,
    onBulkEdit,
    onDuplicateSelected,
    onDeleteSelected,
    onRefresh,
    onExecuteManualAutomation,
    onOpenScriptEditor,
    onApplyView,
    onQuickSaveCurrentView,
    onOpenSaveViewModal,
    onDeleteView,
    onToggleColumnFilters,
    onOpenFilterModal,
    onSearchChange,
    onExportExcel,
    onExportCsv,
    onOpenImportModal,
    onOpenOcrModal,
    onOpenEmbedModal,
    onOpenFormattingModal,
    onToggleColumnVisibility,
    onToggleAllColumns,
    onOpenAddColumnModal,
    onOpenHelpModal,
    onToggleWidgetsCollapsed,
    onOpenWidgetModal,
    onOpenApiModal,
    onChangeViewMode,
  } = props;

  const [showViewsDropdown, setShowViewsDropdown] = useState(false);
  const [showImportDropdown, setShowImportDropdown] = useState(false);
  const [showExportDropdown, setShowExportDropdown] = useState(false);
  const [showColumnVisibilityDropdown, setShowColumnVisibilityDropdown] = useState(false);
  const [isSendEmailModalOpen, setIsSendEmailModalOpen] = useState(false);
  const [showAutomationsDropdown, setShowAutomationsDropdown] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Ruční workflow tlačítka nad tabulkou
  const manualAutomations = automations.filter(
    (a) => a.isActive && a.triggerType === "MANUAL_BUTTON"
  );

  // Zjistíme e-mail z označeného řádku (pokud je vybrán právě 1 řádek)
  const selectedRecord = selectedRecordIds.length === 1
    ? records.find((r) => r.id === selectedRecordIds[0])
    : null;

  const detectedEmail = React.useMemo(() => {
    if (!selectedRecord) return "";
    const rawData = (selectedRecord.data || selectedRecord) as Record<string, unknown>;

    // 1. Zkusíme sloupec typu EMAIL
    const emailCol = columns.find(
      (c) => c.type?.toUpperCase() === "EMAIL" || c.key.toLowerCase().includes("email")
    );
    if (emailCol && rawData[emailCol.key] && typeof rawData[emailCol.key] === "string") {
      const val = (rawData[emailCol.key] as string).trim();
      if (val.includes("@")) return val;
    }

    // 2. Fallback: projdeme všechny stringové hodnoty a hledáme první platný e-mail
    for (const key of Object.keys(rawData)) {
      const val = rawData[key];
      if (typeof val === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim())) {
        return val.trim();
      }
    }

    return "";
  }, [selectedRecord, columns]);

  return (
    <>
      <div className="px-2 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3 shrink-0">
        {/* Levá skupina tlačítek akcí */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Tlačítko Přidat řádek (modrý čtverec) */}
          {userPermissions.canCreate && (
            <button
              onClick={onAddRow}
              disabled={loading}
              title="Přidat nový řádek"
              className="w-8 h-8 rounded-lg bg-[#1e60f0] hover:bg-blue-700 text-white flex items-center justify-center font-bold shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
            </button>
          )}

          {/* Upravit vybraný řádek (nebo hromadná úprava při výběru více řádků) */}
          <button
            type="button"
            disabled={selectedRecordIds.length === 0}
            onClick={() => {
              if (selectedRecordIds.length === 1) {
                onEditSelected();
              } else if (selectedRecordIds.length > 1 && userPermissions.canUpdate) {
                onBulkEdit();
              }
            }}
            title={
              selectedRecordIds.length === 0
                ? "Vyberte řádek pro úpravu"
                : selectedRecordIds.length === 1
                  ? "Zobrazit a upravit detail záznamu ve formuláři"
                  : `Hromadná úprava (${selectedRecordIds.length} vybraných řádků)`
            }
            className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors shadow-sm cursor-pointer ${selectedRecordIds.length > 0
              ? "bg-white hover:bg-slate-100 text-slate-700 border-slate-200"
              : "bg-white text-slate-300 border-slate-200 opacity-50 cursor-not-allowed"
              }`}
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>

          {/* Hromadná změna hodnot (Bulk Edit) */}
          {userPermissions.canUpdate && (
            <button
              type="button"
              disabled={selectedRecordIds.length === 0}
              onClick={onBulkEdit}
              title={
                selectedRecordIds.length > 0
                  ? `Hromadná změna hodnot u ${selectedRecordIds.length} vybraných řádků`
                  : "Vyberte řádky pro hromadnou změnu hodnot"
              }
              className={`max-sm:hidden w-8 h-8 rounded-lg border flex items-center justify-center transition-colors shadow-sm cursor-pointer ${selectedRecordIds.length > 0
                ? "bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200 font-bold"
                : "bg-white text-slate-300 border-slate-200 opacity-50 cursor-not-allowed"
                }`}
            >
              <Zap className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Duplikovat záznam (záznamy) */}
          {userPermissions.canCreate && (
            <button
              onClick={onDuplicateSelected}
              disabled={selectedRecordIds.length === 0 || loading}
              title={
                selectedRecordIds.length > 0
                  ? `Duplikovat ${selectedRecordIds.length} vybraných záznamů`
                  : "Vyberte řádek pro duplikaci"
              }
              className="max-sm:hidden w-8 h-8 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center transition-colors shadow-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Smazat vybrané záznamy */}
          {userPermissions.canDelete && (
            <button
              onClick={onDeleteSelected}
              disabled={selectedRecordIds.length === 0 || loading}
              title={
                selectedRecordIds.length > 0
                  ? `Smazat ${selectedRecordIds.length} vybraných záznamů`
                  : "Vyberte řádek ke smazání"
              }
              className="max-sm:hidden w-8 h-8 rounded-lg bg-white hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-slate-700 border border-slate-200 flex items-center justify-center transition-colors shadow-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Obnovit / Refresh & Zrušit výběr */}
          <button
            onClick={onRefresh}
            title="Obnovit tabulku a zrušit výběr"
            className="max-sm:hidden w-8 h-8 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center transition-colors shadow-sm cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          {/* Tisková šablona faktury vybraného řádku */}
          {selectedRecordIds.length > 0 && (
            <Link
              href={`/${workspaceSlug}/${appId}/${table.id}/record/${selectedRecordIds[0]}`}
              title="Tisk faktury / Karta A4 s QR platbou"
              className="max-sm:hidden w-8 h-8 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#1e60f0] border border-blue-200 flex items-center justify-center transition-colors shadow-sm cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
            </Link>
          )}

          {/* Nastavení struktury sloupců */}
          {userPermissions.canManageSchema && (
            <Link
              href={`/${workspaceSlug}/${appId}/${table.id}/settings`}
              title="Správa sloupců (Schema Builder)"
              className="max-sm:hidden w-8 h-8 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center transition-colors shadow-sm cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </Link>
          )}

          {/* VLASTNÍ TLAČÍTKA WORKFLOW NAD TABULKOU – na desktopu inline */}
          {userPermissions.canUpdate && manualAutomations.length > 0 && (
            <div className="max-sm:hidden flex items-center gap-1.5">
              {manualAutomations.map((auto) => {
                const cfg = (auto.triggerConfig || {}) as Record<string, any>;
                const btnColor = cfg.buttonColor || "#059669";
                const btnLabel = cfg.buttonLabel || auto.name;
                const isNoSelection = selectedRecordIds.length === 0;

                return (
                  <button
                    key={auto.id}
                    type="button"
                    onClick={() => onExecuteManualAutomation(auto)}
                    disabled={loading || executingAutomationId === auto.id || isNoSelection}
                    title={
                      isNoSelection
                        ? `Pro spuštění "${auto.name}" nejprve zaškrtněte v tabulce alespoň jeden řádek`
                        : `Spustit workflow "${auto.name}" pro ${selectedRecordIds.length} vybraných záznamů`
                    }
                    className={`px-2.5 py-1.5 rounded-lg text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all ${
                      isNoSelection
                        ? "opacity-40 cursor-not-allowed grayscale-[40%]"
                        : "hover:brightness-110 cursor-pointer"
                    } disabled:opacity-40 disabled:cursor-not-allowed`}
                    style={{ backgroundColor: btnColor }}
                  >
                    {executingAutomationId === auto.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Zap className="w-3.5 h-3.5" />
                    )}
                    <span>{btnLabel}</span>
                    {selectedRecordIds.length > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-black/25 text-[10px] font-mono">
                        {selectedRecordIds.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Workflow dropdown – pouze na mobilu (šetří místo v liště) */}
          {userPermissions.canUpdate && manualAutomations.length > 0 && (
            <div className="relative sm:hidden">
              <button
                type="button"
                onClick={() => setShowAutomationsDropdown(!showAutomationsDropdown)}
                className="h-8 px-2.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 flex items-center gap-1.5 text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                title="Spustit workflow nad vybranými záznamy"
              >
                <Zap className="w-3.5 h-3.5 text-amber-500" />
                <span>Workflow</span>
                <span className="text-[10px] bg-slate-100 text-slate-600 px-1 py-0.2 rounded font-mono">
                  {manualAutomations.length}
                </span>
                <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform ${showAutomationsDropdown ? "rotate-180" : ""}`} />
              </button>

              {showAutomationsDropdown && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowAutomationsDropdown(false)} />
                  <div className="absolute left-0 top-full mt-1 w-60 bg-white rounded-xl shadow-2xl border border-slate-200 py-1.5 z-50 text-xs animate-in fade-in">
                    <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Workflow ({selectedRecordIds.length} vybráno)
                    </div>
                    {manualAutomations.map((auto) => {
                      const cfg = (auto.triggerConfig || {}) as Record<string, any>;
                      const btnColor = cfg.buttonColor || "#059669";
                      const btnLabel = cfg.buttonLabel || auto.name;
                      const isNoSelection = selectedRecordIds.length === 0;

                      return (
                        <button
                          key={auto.id}
                          type="button"
                          onClick={() => {
                            setShowAutomationsDropdown(false);
                            onExecuteManualAutomation(auto);
                          }}
                          disabled={loading || executingAutomationId === auto.id || isNoSelection}
                          className="w-full text-left px-3 py-2 hover:bg-slate-50 flex items-center gap-2.5 text-slate-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          {executingAutomationId === auto.id ? (
                            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                          ) : (
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: btnColor }}
                            />
                          )}
                          <span className="truncate flex-1">{btnLabel}</span>
                          <Zap className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Tlačítko JavaScript Skriptování */}
          {userPermissions.canManageSchema && (
            <button
              type="button"
              onClick={onOpenScriptEditor}
              title="Vlastní JavaScript skriptování pro tabulku"
              className="max-sm:hidden w-8 h-8 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 flex items-center justify-center transition-colors shadow-sm cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" />
            </button>
          )}

          <div className="h-5 w-px bg-slate-200 mx-1 hidden sm:block" />

          {/* PŘEPÍNAČ ULOŽENÝCH POHLEDŮ (VIEWS SWITCHER) */}
          <div className="relative z-40">
            <button
              type="button"
              onClick={() => {
                setShowViewsDropdown(!showViewsDropdown);
                setShowExportDropdown(false);
                setShowImportDropdown(false);
                setShowColumnVisibilityDropdown(false);
              }}
              className="flex items-center gap-2 px-2 sm:px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 shadow-sm transition-colors cursor-pointer"
              title="Přepnout nebo uložit nastavení zobrazení tabulky"
            >
              <Bookmark className="w-3.5 h-3.5 text-[#1e60f0]" />
              <span className="hidden sm:inline max-w-[130px] truncate">{activeViewObj?.name || "Výchozí zobrazení"}</span>
              {activeViewObj?.isDefault && (
                <span className="text-[11px] text-amber-500 font-bold" title="Výchozí pohled">★</span>
              )}
              <ChevronDown className="w-3 h-3 text-slate-400 ml-0.5" />
            </button>

            {showViewsDropdown && (
              <div className="absolute left-0 mt-1 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-xs animate-in fade-in space-y-1">
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                  <span>Pohledy tabulky</span>
                  <span className="text-slate-400">{tableViews.length}</span>
                </div>

                <div className="max-h-56 overflow-y-auto space-y-0.5 px-1">
                  {tableViews.map((v) => {
                    const isActive = v.id === activeViewId;
                    return (
                      <div
                        key={v.id}
                        onClick={() => {
                          onApplyView(v);
                          setShowViewsDropdown(false);
                        }}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
                          isActive
                            ? "bg-blue-50 text-[#1e60f0] font-semibold"
                            : "hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate flex-1 min-w-0">
                          {isActive ? (
                            <Check className="w-3.5 h-3.5 text-[#1e60f0] shrink-0" />
                          ) : (
                            <div className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span className="truncate">{v.name}</span>
                          {v.isDefault && (
                            <span className="text-[9px] bg-amber-50 text-amber-700 border border-amber-200 px-1 py-0.2 rounded font-bold shrink-0">
                              Výchozí
                            </span>
                          )}
                        </div>

                        {v.id !== "default-grid-view" && (
                          <button
                            type="button"
                            onClick={(e) => onDeleteView(v.id, e)}
                            title="Smazat pohled"
                            className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 transition-colors ml-1 shrink-0"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-slate-100 my-1" />

                <div className="px-1 space-y-0.5">
                  <button
                    type="button"
                    onClick={onQuickSaveCurrentView}
                    className="w-full text-left px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5 text-slate-500" />
                    <span>Uložit změny v pohledu</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onOpenSaveViewModal("", false);
                      setShowViewsDropdown(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 text-xs text-[#1e60f0] hover:bg-blue-50 rounded-lg font-semibold flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#1e60f0]" />
                    <span>Uložit jako nový pohled...</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Indikátory oprávnění */}
          {userPermissions.level === "READ_ONLY" && (
            <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold flex items-center gap-1.5 shadow-xs">
              <Eye className="w-3.5 h-3.5 text-amber-600" />
              <span>Pouze pro čtení</span>
            </span>
          )}
          {userPermissions.onlyOwnRecords && (
            <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 text-xs font-semibold flex items-center gap-1.5 shadow-xs">
              <UserCheck className="w-3.5 h-3.5 text-blue-600" />
              <span>Pouze vaše záznamy</span>
            </span>
          )}

          {/* Indikátor počtu vybraných řádků */}
          {selectedRecordIds.length > 0 && (
            <div className="flex items-center gap-2 bg-blue-50 text-blue-700 px-2.5 py-1 rounded-lg text-xs font-semibold border border-blue-200 ml-1 animate-in fade-in">
              <span>
                Vybráno: <strong>{selectedRecordIds.length}</strong>{" "}
                {selectedRecordIds.length === 1
                  ? "řádek"
                  : selectedRecordIds.length < 5
                    ? "řádky"
                    : "řádků"}
              </span>

              {/* Tlačítko pro odeslání e-mailu */}
              <button
                type="button"
                onClick={() => setIsSendEmailModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white hover:bg-blue-100 text-[#1e60f0] border border-blue-200 text-[11px] font-semibold transition-colors shadow-2xs cursor-pointer ml-1"
                title={
                  detectedEmail
                    ? `Odeslat e-mail na ${detectedEmail}`
                    : "Odeslat e-mail"
                }
              >
                <Mail className="w-3 h-3 text-[#1e60f0]" />
                <span>Napsat e-mail</span>
                {detectedEmail && (
                  <span className="text-[10px] text-blue-600 font-normal max-w-[120px] truncate hidden sm:inline">
                    ({detectedEmail})
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={onClearSelection}
                className="text-blue-500 hover:text-blue-800 text-[11px] underline cursor-pointer ml-1"
              >
                Zrušit
              </button>
            </div>
          )}
        </div>

        {/* Pravá skupina tlačítek akcí */}
        <div className="flex items-center gap-2 min-w-0">
          {/* Mobilní menu „Více“ – obsahuje méně používané nástroje */}
          <button
            type="button"
            onClick={() => setShowMobileMenu(true)}
            aria-label="Další nástroje tabulky"
            className="sm:hidden w-8 h-8 rounded-lg border bg-white hover:bg-slate-50 text-slate-700 border-slate-200 flex items-center justify-center transition-colors shadow-sm cursor-pointer"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {/* Tlačítko pokročilého filtru (s možností nerovná se, obsahuje, atd.) */}
          {onOpenFilterModal && (
            <button
              type="button"
              onClick={onOpenFilterModal}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer ${
                filterRulesCount > 0
                  ? "bg-[#1e60f0]/10 text-[#1e60f0] border-[#1e60f0]/30"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
              title={
                filterRulesCount > 0
                  ? `Pokročilé filtrování (${filterRulesCount} aktivních pravidel)`
                  : "Pokročilé filtrování tabulky"
              }
            >
              <Filter className="w-3.5 h-3.5" />
              <span className="hidden lg:inline text-[11px]">Filtry</span>
              {filterRulesCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-[#1e60f0] text-white text-[10px] flex items-center justify-center font-bold">
                  {filterRulesCount}
                </span>
              )}
            </button>
          )}

          {/* Tlačítko filtru s počítadlem aktivních filtrů v záhlaví sloupců */}
          <button
            onClick={onToggleColumnFilters}
            className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors shadow-sm cursor-pointer relative ${
              showColumnFilters || activeFilterCount > 0
                ? "bg-slate-100 text-slate-800 border-slate-300"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
            title="Zobrazit / skrýt rychlé vyhledávání v záhlaví sloupců"
          >
            <ListFilter className="w-3.5 h-3.5" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-slate-700 text-white text-[9px] flex items-center justify-center font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Vyhledávací pole Hledat... */}
          <div className="relative flex-1 min-w-[84px] sm:flex-none">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={globalSearch}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Hledat... (Ctrl+F)"
              className="w-full sm:w-56 pl-8 pr-10 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#1e60f0] focus:border-[#1e60f0] placeholder:text-slate-400 shadow-sm"
            />
            {!globalSearch ? (
              <kbd className="hidden sm:inline-flex items-center text-[9px] font-mono text-slate-400 bg-slate-100 border border-slate-200 px-1 py-0.5 rounded absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                ⌘F
              </kbd>
            ) : (
              <button
                onClick={() => onSearchChange("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Klikací pozadí pro zavření dropdownů */}
          {(showImportDropdown || showExportDropdown) && (
            <div
              className="fixed inset-0 z-30"
              onClick={() => {
                setShowImportDropdown(false);
                setShowExportDropdown(false);
              }}
            />
          )}

          {/* IKONKOVÉ TLAČÍTKO: IMPORT (s rozbalovací nabídkou dle požadavku) */}
          <div className="relative z-40 max-sm:hidden">
            <button
              onClick={() => {
                setShowImportDropdown(!showImportDropdown);
                setShowExportDropdown(false);
              }}
              title="Importovat data (Excel, CSV, OCR Faktura)"
              className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors shadow-sm cursor-pointer ${showImportDropdown
                ? "bg-blue-50 text-[#1e60f0] border-blue-300"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
            >
              <Upload className="w-3.5 h-3.5" />
            </button>

            {showImportDropdown && (
              <div className="absolute right-0 mt-1 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-xs animate-in fade-in">
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Možnosti importu
                </div>
                <button
                  onClick={() => { setShowImportDropdown(false); onOpenImportModal(); }}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 flex items-center gap-3 text-slate-700 transition-colors"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <div className="font-semibold text-slate-800">Import z Excelu (.xlsx)</div>
                    <div className="text-[10px] text-slate-400">Načíst data ze souboru Excel</div>
                  </div>
                </button>
                <button
                  onClick={() => { setShowImportDropdown(false); onOpenImportModal(); }}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 flex items-center gap-3 text-slate-700 transition-colors"
                >
                  <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                  <div>
                    <div className="font-semibold text-slate-800">Import z CSV</div>
                    <div className="text-[10px] text-slate-400">Textový soubor oddělený čárkou</div>
                  </div>
                </button>
                <div className="border-t border-slate-100 my-1" />
                <button
                  onClick={() => { setShowImportDropdown(false); onOpenOcrModal(); }}
                  className="w-full text-left px-3.5 py-2 hover:bg-indigo-50/70 flex items-center gap-3 text-slate-700 transition-colors"
                >
                  <ScanText className="w-4 h-4 text-indigo-600 shrink-0" />
                  <div>
                    <div className="font-bold text-indigo-900 flex items-center gap-1.5">
                      <span>Import faktury (OCR)</span>
                      <span className="text-[9px] bg-indigo-100 text-indigo-700 px-1 py-0.2 rounded font-semibold">
                        AI
                      </span>
                    </div>
                    <div className="text-[10px] text-indigo-500">Vytěžit z PDF nebo obrázku faktury</div>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* IKONKOVÉ TLAČÍTKO: EXPORT (s rozbalovací nabídkou dle požadavku) */}
          <div className="relative z-40 max-sm:hidden">
            <button
              onClick={() => {
                setShowExportDropdown(!showExportDropdown);
                setShowImportDropdown(false);
              }}
              title="Exportovat data (Excel, CSV)"
              className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors shadow-sm cursor-pointer ${showExportDropdown
                ? "bg-blue-50 text-[#1e60f0] border-blue-300"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
            >
              <Download className="w-3.5 h-3.5" />
            </button>

            {showExportDropdown && (
                <div className="absolute right-0 mt-1 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-xs animate-in fade-in">
                  <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                    <span>Možnosti exportu</span>
                    {selectedRecordIds.length > 0 && (
                      <span className="text-blue-600 font-bold text-[9px] bg-blue-50 px-1.5 py-0.5 rounded">
                        {selectedRecordIds.length} vybráno
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      setShowExportDropdown(false);
                      onExportExcel();
                    }}
                    className="w-full text-left px-3.5 py-2 hover:bg-slate-50 flex items-center gap-3 text-slate-700 transition-colors"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-800">
                        Export do Excelu (.xlsx)
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {selectedRecordIds.length > 0
                          ? `Exportuje ${selectedRecordIds.length} vybraných řádků`
                          : `Všech ${totalRecordsCount} záznamů v tabulce`}
                      </div>
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      setShowExportDropdown(false);
                      onExportCsv();
                    }}
                    className="w-full text-left px-3.5 py-2 hover:bg-slate-50 flex items-center gap-3 text-slate-700 transition-colors"
                  >
                    <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-800">Export do CSV</div>
                      <div className="text-[10px] text-slate-400">
                        {selectedRecordIds.length > 0
                          ? `Exportuje ${selectedRecordIds.length} vybraných řádků`
                          : `UTF-8 formát s českou diakritikou`}
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* Zveřejnit webový formulář (Iframe & Veřejný odkaz) */}
            {userPermissions.canManageSchema && (
              <button
                type="button"
                onClick={onOpenEmbedModal}
                title={
                  isFormPublic
                    ? "Veřejný webový formulář je aktivní – zobrazit odkaz a Iframe"
                    : "Zveřejnit webový formulář (Iframe & Veřejný odkaz)"
                }
                className={`max-sm:hidden w-8 h-8 rounded-lg border flex items-center justify-center transition-colors shadow-sm cursor-pointer relative ${
                  isFormPublic
                    ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-300"
                    : "bg-white hover:bg-slate-100 text-slate-700 border-slate-200"
                }`}
              >
                <Share2 className="w-3.5 h-3.5" />
                {isFormPublic && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-emerald-500 rounded-full border-2 border-white" />
                )}
              </button>
            )}

            {/* Tlačítko Odeslat e-mail */}
            <button
              type="button"
              onClick={() => setIsSendEmailModalOpen(true)}
              title={
                detectedEmail
                  ? `Odeslat e-mail (${detectedEmail})`
                  : "Odeslat e-mail"
              }
              className={`max-sm:hidden w-8 h-8 rounded-lg border flex items-center justify-center transition-colors shadow-sm cursor-pointer relative ${
                detectedEmail
                  ? "bg-blue-50 hover:bg-blue-100 text-[#1e60f0] border-blue-300"
                  : "bg-white hover:bg-slate-100 text-slate-700 border-slate-200"
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              {detectedEmail && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-[#1e60f0] rounded-full border-2 border-white" />
              )}
            </button>

            {/* Podmíněné formátování */}
            <button
              type="button"
              onClick={onOpenFormattingModal}
              title={
                formattingRulesCount > 0
                  ? `Podmíněné formátování (${formattingRulesCount} aktivních pravidel)`
                  : "Podmíněné formátování"
              }
              className={`max-sm:hidden w-8 h-8 rounded-lg border flex items-center justify-center transition-colors shadow-sm cursor-pointer relative ${
                formattingRulesCount > 0
                  ? "bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-300"
                  : "bg-white hover:bg-slate-100 text-slate-700 border-slate-200"
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              {formattingRulesCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-white rounded-full text-[9px] font-bold flex items-center justify-center shadow-xs">
                  {formattingRulesCount}
                </span>
              )}
            </button>

            {/* Rychlé zobrazení / skrytí sloupců v tabulce */}
            <div className="relative z-40">
              <button
                type="button"
                onClick={() => {
                  setShowColumnVisibilityDropdown(!showColumnVisibilityDropdown);
                  setShowExportDropdown(false);
                  setShowImportDropdown(false);
                }}
                title={`Zobrazit / skrýt sloupce v tabulce (${visibleColumns.length}/${columns.length})`}
                className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors shadow-sm cursor-pointer ${
                  hiddenColumnKeys.length > 0
                    ? "bg-blue-50 text-[#1e60f0] border-blue-300"
                    : "bg-white hover:bg-slate-100 text-slate-700 border-slate-200"
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>

              {showColumnVisibilityDropdown && (
                <div className="absolute right-0 mt-1 w-60 bg-white rounded-xl shadow-xl border border-slate-200 p-2 z-50 text-xs animate-in fade-in space-y-1.5">
                  <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 px-1 text-[11px] font-bold text-slate-500 uppercase">
                    <span>Sloupce ({visibleColumns.length}/{columns.length})</span>
                    <button
                      type="button"
                      onClick={() => onToggleAllColumns(true)}
                      className="text-blue-600 hover:underline text-[10px] font-semibold cursor-pointer"
                    >
                      Zobrazit vše
                    </button>
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-0.5 pr-0.5">
                    {columns.map((c) => {
                      const isHidden = hiddenColumnKeys.includes(c.key);
                      return (
                        <label
                          key={c.id}
                          className="flex items-center justify-between px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer transition-colors select-none"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <input
                              type="checkbox"
                              checked={!isHidden}
                              onChange={() => onToggleColumnVisibility(c.key)}
                              className="w-3.5 h-3.5 rounded text-[#1e60f0] cursor-pointer"
                            />
                            <span className="truncate">{c.label}</span>
                          </div>
                          {isHidden ? (
                            <EyeOff className="w-3 h-3 text-slate-400 shrink-0" />
                          ) : (
                            <Eye className="w-3 h-3 text-blue-600 shrink-0" />
                          )}
                        </label>
                      );
                    })}
                  </div>

                  {userPermissions.canManageSchema && (
                    <div className="pt-2 border-t border-slate-100 mt-2">
                      <button
                        type="button"
                        onClick={() => { setShowColumnVisibilityDropdown(false); onOpenAddColumnModal(); }}
                        className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-semibold rounded transition-colors cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> Přidat nový sloupec
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Centrum nápovědy & Klávesové zkratky */}
            <button
              type="button"
              onClick={onOpenHelpModal}
              title="Centrum nápovědy a klávesové zkratky (?)"
              className="max-sm:hidden w-8 h-8 rounded-lg border bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-800 border-slate-200 flex items-center justify-center transition-colors shadow-sm cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-blue-600" />
            </button>

            {/* Widgety přepínač / přidat */}
            {widgetsCount > 0 ? (
              <button
                type="button"
                onClick={onToggleWidgetsCollapsed}
                title={isWidgetsCollapsed ? `Rozbalit widgety (${widgetsCount})` : "Sbalit widgety pro maximální výšku tabulky"}
                className={`max-sm:hidden h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer ${
                  !isWidgetsCollapsed
                    ? "bg-blue-50 text-blue-700 border-blue-200"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                <span className="hidden md:inline">Widgety</span>
                <span className="text-[10px] bg-slate-100 text-slate-600 px-1 py-0.2 rounded font-mono">
                  {widgetsCount}
                </span>
                {isWidgetsCollapsed ? <ChevronDown className="w-3 h-3 text-slate-400" /> : <ChevronUp className="w-3 h-3 text-blue-600" />}
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleWidgetsCollapsed}
                title={isWidgetsCollapsed ? "Otevřít lištu widgetů" : "Skrýt lištu widgetů"}
                className={`max-sm:hidden w-8 h-8 rounded-lg border flex items-center justify-center transition-colors shadow-sm cursor-pointer ${
                  !isWidgetsCollapsed
                    ? "bg-blue-50 text-blue-700 border-blue-200"
                    : "bg-white hover:bg-slate-100 text-slate-700 border-slate-200"
                }`}
              >
                <Puzzle className="w-3.5 h-3.5 text-blue-600" />
              </button>
            )}

          {/* Přepínače zobrazení (Grid, Calendar, Kanban, List, Maximize) */}
          <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white shadow-sm">
            <button
              type="button"
              onClick={() => onChangeViewMode("GRID")}
              title="Tabulkové zobrazení"
              className={`p-1.5 transition-colors cursor-pointer ${activeView === "GRID"
                ? "bg-[#eaf2ff] text-[#1e60f0] font-bold"
                : "text-slate-400 hover:text-slate-700 hover:bg-slate-50"
                }`}
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode("CALENDAR")}
              title="Kalendářní zobrazení"
              className={`p-1.5 transition-colors cursor-pointer ${activeView === "CALENDAR"
                ? "bg-[#eaf2ff] text-[#1e60f0] font-bold"
                : "text-slate-400 hover:text-slate-700 hover:bg-slate-50"
                }`}
            >
              <Calendar className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode("KANBAN")}
              title="Kanban zobrazení"
              className={`p-1.5 transition-colors cursor-pointer ${activeView === "KANBAN"
                ? "bg-[#eaf2ff] text-[#1e60f0] font-bold"
                : "text-slate-400 hover:text-slate-700 hover:bg-slate-50"
                }`}
            >
              <Kanban className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode("GRID")}
              title="Mřížkové zobrazení"
              className={`max-sm:hidden p-1.5 transition-colors cursor-pointer ${activeView === "GRID"
                ? "bg-[#eaf2ff] text-[#1e60f0] font-bold"
                : "text-slate-400 hover:text-slate-700 hover:bg-slate-50"
                }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (!document.fullscreenElement) {
                  document.documentElement.requestFullscreen?.();
                } else {
                  document.exitFullscreen?.();
                }
              }}
              title="Celá obrazovka"
              className="max-sm:hidden p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobilní panel „Více“ – méně používané nástroje tabulky */}
      {showMobileMenu && (
        <>
          <div
            className="fixed inset-0 z-[55] bg-slate-900/40 backdrop-blur-xs sm:hidden"
            onClick={() => setShowMobileMenu(false)}
          />
          <div className="fixed inset-x-0 bottom-0 z-[60] sm:hidden bg-white rounded-t-2xl shadow-2xl flex flex-col max-h-[78dvh] animate-in slide-in-from-bottom-4">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 shrink-0">
              <h3 className="text-sm font-bold text-slate-900">Nástroje tabulky</h3>
              <button
                type="button"
                onClick={() => setShowMobileMenu(false)}
                aria-label="Zavřít"
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto overscroll-contain p-3 grid grid-cols-2 gap-2 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
              <MobileActionButton
                icon={<RefreshCw className="w-4 h-4 text-slate-500" />}
                label="Obnovit"
                hint="Zrušit výběr"
                onClick={() => {
                  onRefresh();
                  setShowMobileMenu(false);
                }}
              />

              <MobileActionButton
                icon={<Zap className="w-4 h-4 text-amber-500" />}
                label="Hromadná úprava"
                hint={selectedRecordIds.length > 0 ? `${selectedRecordIds.length} vybráno` : "Vyberte řádky"}
                disabled={!userPermissions.canUpdate || selectedRecordIds.length === 0}
                onClick={() => {
                  onBulkEdit();
                  setShowMobileMenu(false);
                }}
              />

              {userPermissions.canCreate && (
                <MobileActionButton
                  icon={<Copy className="w-4 h-4 text-slate-500" />}
                  label="Duplikovat"
                  hint={selectedRecordIds.length > 0 ? `${selectedRecordIds.length} vybráno` : "Vyberte řádky"}
                  disabled={selectedRecordIds.length === 0}
                  onClick={() => {
                    onDuplicateSelected();
                    setShowMobileMenu(false);
                  }}
                />
              )}

              {userPermissions.canDelete && (
                <MobileActionButton
                  icon={<Trash2 className="w-4 h-4" />}
                  label="Smazat"
                  hint={selectedRecordIds.length > 0 ? `${selectedRecordIds.length} vybráno` : "Vyberte řádky"}
                  danger
                  disabled={selectedRecordIds.length === 0}
                  onClick={() => {
                    onDeleteSelected();
                    setShowMobileMenu(false);
                  }}
                />
              )}

              {selectedRecordIds.length > 0 && (
                <Link
                  href={`/${workspaceSlug}/${appId}/${table.id}/record/${selectedRecordIds[0]}`}
                  onClick={() => setShowMobileMenu(false)}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl border bg-white text-slate-700 border-slate-200 hover:bg-slate-50 transition-colors"
                >
                  <Printer className="shrink-0 w-4 h-4 text-[#1e60f0]" />
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold truncate">Tisk / karta A4</span>
                    <span className="block text-[10px] text-slate-400 truncate">Vybraný záznam</span>
                  </span>
                </Link>
              )}

              <MobileActionButton
                icon={<Upload className="w-4 h-4 text-emerald-600" />}
                label="Import dat"
                hint="Excel / CSV"
                onClick={() => {
                  onOpenImportModal();
                  setShowMobileMenu(false);
                }}
              />

              <MobileActionButton
                icon={<ScanText className="w-4 h-4 text-indigo-600" />}
                label="Import faktury"
                hint="OCR z PDF / obrázku"
                onClick={() => {
                  onOpenOcrModal();
                  setShowMobileMenu(false);
                }}
              />

              <MobileActionButton
                icon={<FileSpreadsheet className="w-4 h-4 text-emerald-600" />}
                label="Export Excel"
                hint=".xlsx"
                onClick={() => {
                  onExportExcel();
                  setShowMobileMenu(false);
                }}
              />

              <MobileActionButton
                icon={<FileText className="w-4 h-4 text-blue-600" />}
                label="Export CSV"
                hint="UTF-8"
                onClick={() => {
                  onExportCsv();
                  setShowMobileMenu(false);
                }}
              />

              <MobileActionButton
                icon={<Mail className="w-4 h-4 text-[#1e60f0]" />}
                label="Odeslat e-mail"
                hint={detectedEmail || "Vybranému záznamu"}
                onClick={() => {
                  setIsSendEmailModalOpen(true);
                  setShowMobileMenu(false);
                }}
              />

              <MobileActionButton
                icon={<Palette className="w-4 h-4 text-amber-600" />}
                label="Formátování"
                hint={formattingRulesCount > 0 ? `${formattingRulesCount} pravidel` : "Podmíněné barvy"}
                onClick={() => {
                  onOpenFormattingModal();
                  setShowMobileMenu(false);
                }}
              />

              {userPermissions.canManageSchema && (
                <MobileActionButton
                  icon={<Share2 className="w-4 h-4 text-emerald-600" />}
                  label="Webový formulář"
                  hint={isFormPublic ? "Aktivní" : "Iframe a odkaz"}
                  onClick={() => {
                    onOpenEmbedModal();
                    setShowMobileMenu(false);
                  }}
                />
              )}

              {userPermissions.canManageSchema && (
                <MobileActionButton
                  icon={<Code2 className="w-4 h-4 text-indigo-600" />}
                  label="Skripty"
                  hint="JavaScript"
                  onClick={() => {
                    onOpenScriptEditor();
                    setShowMobileMenu(false);
                  }}
                />
              )}

              {userPermissions.canManageSchema && (
                <Link
                  href={`/${workspaceSlug}/${appId}/${table.id}/settings`}
                  onClick={() => setShowMobileMenu(false)}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl border bg-white text-slate-700 border-slate-200 hover:bg-slate-50 transition-colors"
                >
                  <SlidersHorizontal className="shrink-0 w-4 h-4 text-slate-500" />
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold truncate">Nastavení sloupců</span>
                    <span className="block text-[10px] text-slate-400 truncate">Schema Builder</span>
                  </span>
                </Link>
              )}

              <MobileActionButton
                icon={<Flame className="w-4 h-4 text-amber-500" />}
                label={isWidgetsCollapsed ? "Rozbalit widgety" : "Sbalit widgety"}
                hint={
                  widgetsCount === 1
                    ? "1 widget"
                    : widgetsCount >= 2 && widgetsCount <= 4
                      ? `${widgetsCount} widgety`
                      : `${widgetsCount} widgetů`
                }
                onClick={() => {
                  onToggleWidgetsCollapsed();
                  setShowMobileMenu(false);
                }}
              />

              <MobileActionButton
                icon={<HelpCircle className="w-4 h-4 text-blue-600" />}
                label="Nápověda"
                hint="Zkratky a průvodce"
                onClick={() => {
                  onOpenHelpModal();
                  setShowMobileMenu(false);
                }}
              />
            </div>
          </div>
        </>
      )}

      {/* Modal pro odeslání e-mailu (podpora fronty e-mailů a předvyplnění z označeného řádku) */}
      <SendEmailModal
        isOpen={isSendEmailModalOpen}
        onClose={() => setIsSendEmailModalOpen(false)}
        workspaceSlug={workspaceSlug}
        defaultTo={detectedEmail}
        recordId={selectedRecord?.id || null}
        recordData={(selectedRecord?.data || selectedRecord) as Record<string, unknown> | null}
        columns={columns}
      />
    </>
  );
}
