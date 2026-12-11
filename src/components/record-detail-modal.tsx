"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  X,
  Save,
  Printer,
  Copy,
  Trash2,
  Type,
  Loader2,
  Eye,
  Layers,
  Rows,
} from "lucide-react";
import RelationPickerModal from "./relation-picker-modal";
import SubTableGrid from "./sub-table-grid";
import RecordFieldInput, { getColIcon, Column } from "./record/record-field-input";
import RecordAuditTab from "./record/record-audit-tab";
import { formatDateTime } from "@/lib/utils";
import { useDialog } from "@/components/ui/dialog-provider";

export type { Column };

export interface RecordItem {
  id: string;
  data: Record<string, unknown>;
  createdAt: string;
  source: string;
}

export interface TableData {
  id: string;
  name: string;
  singularName: string;
  columns: Column[];
  records?: RecordItem[];
}

export interface LinkedChildTable {
  table: {
    id: string;
    name: string;
    singularName: string;
    columns: Column[];
  };
  relationColumnKey: string;
  relationColumnLabel: string;
}

interface RecordDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: RecordItem | null;
  table: TableData;
  columns: Column[];
  workspaceSlug: string;
  appId: string;
  badgeShape?: "circle" | "square";
  readOnly?: boolean;
  linkedChildTables?: LinkedChildTable[];
  allTables?: TableData[];
  onSave: (recordId: string, updatedData: Record<string, unknown>) => Promise<void>;
  onDuplicate?: (recordId: string) => void;
  onDelete?: (recordId: string) => void;
}

export default function RecordDetailModal({
  isOpen,
  onClose,
  record,
  table,
  columns,
  workspaceSlug,
  appId,
  badgeShape = "circle",
  readOnly = false,
  linkedChildTables = [],
  allTables = [],
  onSave,
  onDuplicate,
  onDelete,
}: RecordDetailModalProps) {
  const { confirm, alert } = useDialog();
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("fields");

  // Rozvržení zobrazení podřízených položek: "inline" (pod sebou - výchozí) nebo "tabs" (v záložkách)
  const [subtablesLayout, setSubtablesLayout] = useState<"inline" | "tabs">(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(`subtables_layout_${table.id}`);
      if (saved === "inline" || saved === "tabs") return saved;
    }
    return ((table as any)?.config?.subtablesLayout as "inline" | "tabs") || "inline";
  });

  const handleLayoutChange = (mode: "inline" | "tabs") => {
    setSubtablesLayout(mode);
    if (typeof window !== "undefined") {
      localStorage.setItem(`subtables_layout_${table.id}`, mode);
    }
    if (mode === "inline" && activeTab.startsWith("child_")) {
      setActiveTab("fields");
    }
  };

  // Cache pro textové popisy relačních záznamů (Číselníky)
  const [relationLabels, setRelationLabels] = useState<Record<string, string>>({});
  const [activeRelationPicker, setActiveRelationPicker] = useState<{
    colKey: string;
    targetTableId: string;
    displayColumnKey?: string;
    allowCreateNew?: boolean;
    selectedId?: string | null;
  } | null>(null);

  // Synchronizace formuláře s vybraným záznamem
  useEffect(() => {
    if (record) {
      setFormData({ ...record.data });
    } else {
      setFormData({});
    }
  }, [record]);

  // Automatické načtení popisků pro relační hodnoty (Číselníky)
  useEffect(() => {
    columns.forEach((col) => {
      if (col.type === "RELATION") {
        const recId = formData[col.key];
        const targetTableId = (col.config as any)?.targetTableId;
        const dispKey = (col.config as any)?.displayColumnKey;
        if (recId && typeof recId === "string" && !relationLabels[recId] && targetTableId) {
          const targetTable = allTables?.find((t) => t.id === targetTableId);
          const foundRec = targetTable?.records?.find((r) => r.id === recId);
          if (foundRec) {
            const lbl = dispKey && foundRec.data[dispKey]
              ? String(foundRec.data[dispKey])
              : String(Object.values(foundRec.data)[0] || recId);
            setRelationLabels((prev) => ({ ...prev, [recId]: lbl }));
          } else {
            fetch(`/api/tables/${targetTableId}/records`)
              .then((r) => r.json())
              .then((d) => {
                if (d.records) {
                  const targetRec = d.records.find((r: any) => r.id === recId);
                  if (targetRec) {
                    const lbl = dispKey && targetRec.data[dispKey]
                      ? String(targetRec.data[dispKey])
                      : String(Object.values(targetRec.data)[0] || recId);
                    setRelationLabels((prev) => ({ ...prev, [recId]: lbl }));
                  }
                }
              })
              .catch(() => {});
          }
        }
      }
    });
  }, [columns, formData, allTables, relationLabels]);

  if (!isOpen || !record) return null;

  const primaryCol = columns.find((c) => c.isPrimary) || columns[0];
  const recordTitle = String(formData[primaryCol?.key] || "Detail záznamu");

  const handleFieldChange = (key: string, value: unknown) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  // Nahrání souboru na server
  const handleFileUpload = async (colKey: string, file: File) => {
    setUploadingField(colKey);
    try {
      const data = new FormData();
      data.append("file", file);
      if (workspaceSlug) {
        data.append("workspaceSlug", workspaceSlug);
      }

      const res = await fetch("/api/upload", { method: "POST", body: data });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Chyba při nahrávání souboru");

      handleFieldChange(colKey, json.url);
    } catch (err) {
      console.error(err);
      await alert(err instanceof Error ? err.message : "Nahrání souboru se nezdařilo");
    } finally {
      setUploadingField(null);
    }
  };

  // Uložení formuláře
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(record.id, formData);
      onClose();
    } catch (err) {
      console.error(err);
      await alert("Chyba při ukládání záznamu.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl h-[88dvh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
        {/* 1. HLAVIČKA MODÁLU */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2 sm:gap-4 bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-3 truncate min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-[#1e60f0] font-bold flex items-center justify-center shrink-0 shadow-xs">
              <Type className="w-5 h-5" />
            </div>
            <div className="truncate min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 truncate">
                  {recordTitle}
                </h2>
                <span className="hidden sm:inline text-[10px] font-mono bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded">
                  ID: {record.id.slice(0, 8)}
                </span>
                {record.source === "OCR" && (
                  <span className="text-[10px] font-bold bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded">
                    OCR Faktura
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Tabulka: <strong className="text-slate-700">{table.name}</strong> • Vytvořeno:{" "}
                {formatDateTime(record.createdAt)}
              </p>
            </div>
          </div>

          {/* Akční tlačítka v hlavičce */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href={`/${workspaceSlug}/${appId}/${table.id}/record/${record.id}`}
              title="Otevřít tiskovou šablonu (Faktura / Karta A4)"
              className="hidden sm:inline-flex p-2 text-slate-600 hover:text-[#1e60f0] hover:bg-blue-50 rounded-lg border border-slate-200 transition-colors"
            >
              <Printer className="w-4 h-4" />
            </Link>

            {onDuplicate && (
              <button
                type="button"
                onClick={() => onDuplicate(record.id)}
                title="Duplikovat tento záznam"
                className="hidden sm:inline-flex p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors"
              >
                <Copy className="w-4 h-4" />
              </button>
            )}

            {!readOnly && onDelete && (
              <button
                type="button"
                onClick={async () => {
                  const isConfirmed = await confirm({
                    title: "Smazat záznam?",
                    message: "Opravdu si přejete smazat tento záznam? Tato akce je nevratná.",
                    confirmText: "Smazat",
                    variant: "danger",
                  });
                  if (isConfirmed) {
                    onDelete(record.id);
                    onClose();
                  }
                }}
                title="Smazat záznam"
                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg border border-slate-200 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              title="Zavřít"
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors ml-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2. PŘEPÍNAČ ZÁLOŽEK A PŘEPÍNAČ ROZVRŽENÍ */}
        <div className="px-4 sm:px-6 border-b border-slate-200 bg-white flex items-center justify-between gap-2 sm:gap-4 text-xs font-semibold shrink-0">
          <div className="flex items-center gap-6 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab("fields")}
              className={`py-3 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === "fields"
                  ? "border-[#1e60f0] text-[#1e60f0]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              Základní údaje
            </button>

            {/* Podřízené tabulky v záložkách (zobrazí se pouze při zvoleném režimu "tabs") */}
            {subtablesLayout === "tabs" &&
              linkedChildTables?.map((child) => (
                <button
                  key={child.table.id}
                  type="button"
                  onClick={() => setActiveTab(`child_${child.table.id}`)}
                  className={`py-3 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                    activeTab === `child_${child.table.id}`
                      ? "border-[#1e60f0] text-[#1e60f0]"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>{child.table.name}</span>
                </button>
              ))}

            <button
              type="button"
              onClick={() => setActiveTab("audit")}
              className={`py-3 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === "audit"
                  ? "border-[#1e60f0] text-[#1e60f0]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              Historie & Systémová data
            </button>
          </div>

          {/* Přepínač rozvržení: Pod sebou vs. V záložkách */}
          {linkedChildTables && linkedChildTables.length > 0 && (
            <div className="flex items-center gap-2 shrink-0 py-1.5">
              <span className="text-[11px] text-slate-400 font-normal hidden sm:inline">Rozvržení položek:</span>
              <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[11px]">
                <button
                  type="button"
                  onClick={() => handleLayoutChange("inline")}
                  title="Zobrazit položky přímo pod formulářem na jedné obrazovce"
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 ${
                    subtablesLayout === "inline"
                      ? "bg-white text-blue-700 font-bold shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Rows className="w-3.5 h-3.5" />
                  <span>Pod sebou</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleLayoutChange("tabs")}
                  title="Zobrazit položky v samostatných záložkách"
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 ${
                    subtablesLayout === "tabs"
                      ? "bg-white text-blue-700 font-bold shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>V záložkách</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 3. TĚLO MODÁLU S FORMULÁŘEM */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-auto p-4 sm:p-6">
          {readOnly && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-xl flex items-center gap-2">
              <Eye className="w-4 h-4 shrink-0 text-amber-600" />
              <span><strong>Režim pouze pro čtení:</strong> Nemáte oprávnění upravovat záznamy v této tabulce.</span>
            </div>
          )}

          {activeTab === "fields" ? (
            <div className="space-y-6">
              {/* Mřížka formulářových polí */}
              <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 ${readOnly ? "pointer-events-none opacity-80" : ""}`}>
                {columns.map((col) => {
                  const val = formData[col.key];
                  const isFullWidth = col.type === "LONG_TEXT";

                  return (
                    <div
                      key={col.id}
                      className={`space-y-1.5 ${isFullWidth ? "md:col-span-2" : ""}`}
                    >
                      <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                        {getColIcon(col.type)}
                        <span>{col.label}</span>
                        {col.isRequired && <span className="text-rose-500 font-bold">*</span>}
                        {col.isPrimary && (
                          <span className="text-[10px] bg-blue-50 text-[#1e60f0] px-1 py-0.2 rounded font-normal">
                            Primární
                          </span>
                        )}
                      </label>

                      <RecordFieldInput
                        col={col}
                        value={val}
                        readOnly={readOnly}
                        badgeShape={badgeShape}
                        relationLabels={relationLabels}
                        isUploading={uploadingField === col.key}
                        onChange={(newVal) => handleFieldChange(col.key, newVal)}
                        onUpload={(file) => handleFileUpload(col.key, file)}
                        onOpenRelationPicker={setActiveRelationPicker}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Výchozí zobrazení: Podřízené položky přímo pod formulářem (inline) */}
              {subtablesLayout === "inline" && linkedChildTables && linkedChildTables.length > 0 && (
                <div className="mt-8 pt-6 border-t border-slate-200 space-y-6">
                  {linkedChildTables.map((child) => (
                    <div key={child.table.id} className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-md bg-blue-100 text-blue-600 flex items-center justify-center font-bold shadow-2xs">
                            <Layers className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <h3 className="text-xs font-bold text-slate-800">
                              {child.table.name}
                            </h3>
                            <p className="text-[11px] text-slate-400">
                              Položky navázané na tento záznam ({table.singularName || table.name})
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="min-h-[220px]">
                        <SubTableGrid
                          childTable={child.table}
                          parentRecordId={record.id}
                          relationColumnKey={child.relationColumnKey}
                          workspaceSlug={workspaceSlug}
                          appId={appId}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : activeTab.startsWith("child_") ? (
            /* PODŘÍZENÁ TABULKA V SAMOSTATNÉ ZÁLOŽCE */
            <div className="flex-1 overflow-hidden p-2 flex flex-col min-h-[350px]">
              {(() => {
                const childTableId = activeTab.replace("child_", "");
                const childRel = linkedChildTables?.find((c) => c.table.id === childTableId);
                if (!childRel) {
                  return (
                    <div className="p-8 text-center text-xs text-slate-400">
                      Podřízená tabulka nenalezena.
                    </div>
                  );
                }
                return (
                  <div className="flex-1 flex flex-col h-full min-h-0">
                    <SubTableGrid
                      childTable={childRel.table}
                      parentRecordId={record.id}
                      relationColumnKey={childRel.relationColumnKey}
                      workspaceSlug={workspaceSlug}
                      appId={appId}
                    />
                  </div>
                );
              })()}
            </div>
          ) : (
            /* ZÁLOŽKA HISTORIE A SYSTÉMOVÝCH INFORMACÍ */
            <RecordAuditTab
              record={record}
              workspaceSlug={workspaceSlug}
              appId={appId}
              tableId={table.id}
            />
          )}

          {/* 4. PATIČKA S TLAČÍTKY */}
          <div className="pt-6 mt-6 border-t border-slate-200 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              {activeTab.startsWith("child_")
                ? "Položky se ukládají v podřízené tabulce automaticky"
                : readOnly
                ? "Záznam je chráněn proti úpravám nastavením oprávnění"
                : "Všechna data se po uložení propíšou do databáze"}
            </span>
            <div className="flex items-center gap-2">
              {readOnly || activeTab.startsWith("child_") ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 rounded-xl transition-all cursor-pointer shadow-sm"
                >
                  Zavřít
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                  >
                    Zrušit
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 text-xs font-bold text-white bg-[#1e60f0] hover:bg-blue-700 rounded-xl transition-all shadow-md shadow-blue-500/20 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Ukládám...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" /> Uložit změny
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </form>
      </div>

      {/* Relační výběr z číselníku */}
      {activeRelationPicker && (
        <RelationPickerModal
          isOpen={!!activeRelationPicker}
          onClose={() => setActiveRelationPicker(null)}
          targetTableId={activeRelationPicker.targetTableId}
          displayColumnKey={activeRelationPicker.displayColumnKey}
          selectedId={activeRelationPicker.selectedId}
          allowCreateNew={activeRelationPicker.allowCreateNew}
          onSelect={(selectedId, selectedLabel) => {
            handleFieldChange(activeRelationPicker.colKey, selectedId);
            setRelationLabels((prev) => ({ ...prev, [selectedId]: selectedLabel }));
            setActiveRelationPicker(null);
          }}
        />
      )}
    </div>
  );
}
