"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import {
  Plus,
  FileSpreadsheet,
  X,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Search,
  Sparkles,
  Filter,
  Save,
  CheckCircle2,
  Grid,
  Kanban,
  List,
  Pencil,
} from "lucide-react";
import { useDialog } from "@/components/ui/dialog-provider";
import { formatCurrency, formatDate, formatCzechDate, parseCzechDateToIso, slugifyColumnKey, generateUniqueColumnKey } from "@/lib/utils";
import SelectBadge, { SelectOption } from "@/components/select-badge";
import DateCell from "@/components/date-cell";
import RecordDetailModal from "@/components/record-detail-modal";
import KanbanView from "@/components/views/kanban-view";
import CalendarView from "@/components/views/calendar-view";
import WidgetConfigModal, { MetricWidget } from "@/components/widgets/widget-config-modal";
import { applyWidgetFilter, getWidgetFilterRules } from "@/components/widgets/widget-filter";
import BulkEditModal from "@/components/bulk-edit-modal";
import ScriptEditorModal from "@/components/script-editor-modal";
import HelpCenterModal from "@/components/help-center-modal";
import { TableCell } from "@/components/table/table-cell";
import { TableDirtyBar } from "@/components/table/table-dirty-bar";
import { TableFooter } from "@/components/table/table-footer";
import { TableWidgetsBar } from "@/components/table/table-widgets-bar";
import { TableToolbar } from "@/components/table/table-toolbar";
import { OcrModal, ExtractedInvoiceData } from "@/components/table/modals/ocr-modal";
import { AddColumnModal } from "@/components/table/modals/add-column-modal";
import { ImportModal } from "@/components/table/modals/import-modal";
import { EmbedFormModal } from "@/components/table/modals/embed-form-modal";
import { SaveViewModal } from "@/components/table/modals/save-view-modal";
import { ShortcutsModal } from "@/components/table/modals/shortcuts-modal";
import { ApiDocsModal } from "@/components/table/modals/api-docs-modal";
import { ImageLightboxModal } from "@/components/table/modals/image-lightbox-modal";
import { FilterModal, FilterRule } from "@/components/table/modals/filter-modal";
import ConditionalFormattingModal, { FormattingRule, FORMATTING_PRESETS } from "@/components/conditional-formatting-modal";

interface Column {
  id: string;
  key: string;
  label: string;
  type: string;
  isRequired: boolean;
  isPrimary: boolean;
  config: Record<string, unknown>;
}

interface RecordItem {
  id: string;
  data: Record<string, unknown>;
  createdAt: string;
  source: string;
}

interface ViewItem {
  id: string;
  name: string;
  type: string;
  isDefault: boolean;
  isPublic?: boolean;
  shareToken?: string | null;
  config: Record<string, unknown>;
}

interface TableData {
  id: string;
  name: string;
  singularName: string;
  columns: Column[];
  records: RecordItem[];
  views?: ViewItem[];
  automations?: any[];
}

export default function TableViewClient({
  table,
  allTables = [],
  linkedChildTables = [],
  publicFormShareToken,
  initialFormView,
  workspaceSlug,
  appId,
  userPermissions = {
    canRead: true,
    canCreate: true,
    canUpdate: true,
    canDelete: true,
    canManageSchema: true,
    onlyOwnRecords: false,
    level: "FULL_ACCESS",
    role: "ADMIN",
  },
}: {
  table: TableData;
  allTables?: any[];
  linkedChildTables?: any[];
  publicFormShareToken: string | null;
  initialFormView?: any;
  workspaceSlug: string;
  appId: string;
  userPermissions?: {
    canRead: boolean;
    canCreate: boolean;
    canUpdate: boolean;
    canDelete: boolean;
    canManageSchema: boolean;
    onlyOwnRecords: boolean;
    level: string;
    role: string;
  };
}) {
  const { confirm, alert } = useDialog();
  const [records, setRecords] = useState<RecordItem[]>(table.records);
  const [columns, setColumns] = useState<Column[]>(table.columns);
  const [loading, setLoading] = useState(false);
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [selectedRecordIds, setSelectedRecordIds] = useState<string[]>([]);

  // Veřejný formulář (Iframe / Share Form) stavy
  const [shareToken, setShareToken] = useState<string | null>(
    initialFormView?.shareToken || publicFormShareToken || null
  );
  const [isFormPublic, setIsFormPublic] = useState<boolean>(
    Boolean(initialFormView?.isPublic)
  );
  const [formTitle, setFormTitle] = useState<string>(
    (initialFormView?.config as any)?.title || initialFormView?.name || table.name
  );
  const [formDescription, setFormDescription] = useState<string>(
    (initialFormView?.config as any)?.description || "Vyplňte prosím tento formulář."
  );
  const [formFields, setFormFields] = useState<string[]>(
    Array.isArray((initialFormView?.config as any)?.fields)
      ? (initialFormView?.config as any).fields
      : table.columns.map((c) => c.key)
  );
  const [savingFormShare, setSavingFormShare] = useState(false);

  // Podmíněné formátování tabulky
  const [formattingRules, setFormattingRules] = useState<FormattingRule[]>(
    Array.isArray((table.views?.find((v) => v.type === "GRID" && v.isDefault)?.config as any)?.conditionalFormatting)
      ? ((table.views?.find((v) => v.type === "GRID" && v.isDefault)?.config as any).conditionalFormatting as FormattingRule[])
      : []
  );
  const [showFormattingModal, setShowFormattingModal] = useState(false);
  const [isBulkEditModalOpen, setIsBulkEditModalOpen] = useState(false);
  const [pageSize, setPageSize] = useState(25);

  // Pomocná funkce pro zobrazení hodnoty z navázané tabulky (Číselník)
  const getRelationDisplay = (col: Column, val: unknown) => {
    if (!val) return null;
    const targetTableId = (col.config as any)?.targetTableId;
    const dispKey = (col.config as any)?.displayColumnKey;
    if (!targetTableId) return String(val);
    const targetTable = allTables.find((t) => t.id === targetTableId);
    if (!targetTable) return String(val);
    const targetRec = targetTable.records?.find((r: any) => r.id === String(val));
    if (!targetRec) return String(val);
    if (dispKey && targetRec.data[dispKey] !== undefined && targetRec.data[dispKey] !== null) {
      return String(targetRec.data[dispKey]);
    }
    const primaryCol = targetTable.columns?.find((c: any) => c.isPrimary);
    if (primaryCol && targetRec.data[primaryCol.key] !== undefined && targetRec.data[primaryCol.key] !== null) {
      return String(targetRec.data[primaryCol.key]);
    }
    const firstVal = Object.values(targetRec.data).find((v) => typeof v === "string" && v.trim() !== "");
    return firstVal ? String(firstVal) : String(val);
  };
  const [pageIndex, setPageIndex] = useState(1);
  const [showTotals, setShowTotals] = useState(true);

  // Pohledy a detaily záznamu (Pohled Grid / Kanban / Kalendář & Tvar štítků)
  const [activeView, setActiveView] = useState<"GRID" | "KANBAN" | "CALENDAR">("GRID");
  const [badgeShape, setBadgeShape] = useState<"circle" | "square">("circle");
  const [selectedRecordForDetail, setSelectedRecordForDetail] = useState<RecordItem | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Vlastní akční tlačítka nad tabulkou & automatizace
  const [automations, setAutomations] = useState<any[]>(table.automations || []);
  const [executingAutomationId, setExecutingAutomationId] = useState<string | null>(null);

  // Vlastní skriptování & Lightbox obrázků
  const [isScriptModalOpen, setIsScriptModalOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Plovoucí Toast notifikace
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);
  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };
  // Rychlé skrývání / zobrazování sloupců v tabulce
  const [hiddenColumnKeys, setHiddenColumnKeys] = useState<string[]>([]);
  const [showColumnVisibilityDropdown, setShowColumnVisibilityDropdown] = useState(false);

  // Změna pořadí sloupců přetažením záhlaví tabulky (Drag & Drop)
  const [draggedColKey, setDraggedColKey] = useState<string | null>(null);
  const [dragOverColKey, setDragOverColKey] = useState<string | null>(null);

  const handleHeaderDragStart = (e: React.DragEvent, key: string) => {
    setDraggedColKey(key);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", key);
  };
  const handleHeaderDragOver = (e: React.DragEvent, key: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverColKey !== key) {
      setDragOverColKey(key);
    }
  };
  const handleHeaderDrop = async (e: React.DragEvent, targetKey: string) => {
    e.preventDefault();
    setDragOverColKey(null);
    if (!draggedColKey || draggedColKey === targetKey) {
      setDraggedColKey(null);
      return;
    }

    const sourceIdx = columns.findIndex((c) => c.key === draggedColKey);
    const targetIdx = columns.findIndex((c) => c.key === targetKey);
    if (sourceIdx === -1 || targetIdx === -1) {
      setDraggedColKey(null);
      return;
    }

    const newCols = [...columns];
    const [moved] = newCols.splice(sourceIdx, 1);
    newCols.splice(targetIdx, 0, moved);

    setColumns(newCols);
    setDraggedColKey(null);

    try {
      const columnIds = newCols.map((c) => c.id);
      await fetch(`/api/tables/${table.id}/columns`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ columnIds }),
      });
      showToast("Pořadí sloupců bylo uloženo", "success");
    } catch (err) {
      console.error(err);
    }
  };

  // Šířky sloupců (Column Resizing)
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({});

  const handleResizeMouseDown = (colKey: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const thElement = (e.currentTarget.parentElement as HTMLElement);
    const startWidth = thElement ? thElement.offsetWidth : (columnWidths[colKey] || 150);

    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const newWidth = Math.max(70, startWidth + deltaX);
      setColumnWidths((prev) => ({
        ...prev,
        [colKey]: newWidth,
      }));
    };

    const onMouseUp = () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  // Správa vlastních pohledů (GRID Views)
  const [tableViews, setTableViews] = useState<ViewItem[]>(() => {
    const gridViews = (table.views || []).filter((v) => v.type === "GRID");
    if (gridViews.length > 0) return gridViews;
    return [
      {
        id: "default-grid-view",
        name: "Výchozí zobrazení",
        type: "GRID",
        isDefault: true,
        config: {},
      },
    ];
  });

  const [activeViewId, setActiveViewId] = useState<string>(() => {
    const gridViews = (table.views || []).filter((v) => v.type === "GRID");
    const def = gridViews.find((v) => v.isDefault) || gridViews[0];
    return def ? def.id : "default-grid-view";
  });

  const [showViewsDropdown, setShowViewsDropdown] = useState(false);
  const [showSaveViewModal, setShowSaveViewModal] = useState(false);
  const [saveViewName, setSaveViewName] = useState("");
  const [saveViewIsDefault, setSaveViewIsDefault] = useState(false);
  const [savingView, setSavingView] = useState(false);

  const activeViewObj = useMemo(() => {
    return tableViews.find((v) => v.id === activeViewId) || tableViews[0];
  }, [tableViews, activeViewId]);

  // Aktivace vybraného pohledu
  const applyView = (view: ViewItem) => {
    setActiveViewId(view.id);
    const cfg = (view.config || {}) as Record<string, any>;

    // 1. Šířky sloupců
    if (cfg.columnWidths && typeof cfg.columnWidths === "object") {
      setColumnWidths(cfg.columnWidths);
    } else {
      setColumnWidths({});
    }

    // 2. Pořadí sloupců
    if (Array.isArray(cfg.columnOrder) && cfg.columnOrder.length > 0) {
      setColumns((prevCols) => {
        const orderMap = new Map(cfg.columnOrder.map((key: string, idx: number) => [key, idx]));
        return [...prevCols].sort((a, b) => {
          const idxA = orderMap.has(a.key) ? (orderMap.get(a.key) as number) : 999;
          const idxB = orderMap.has(b.key) ? (orderMap.get(b.key) as number) : 999;
          return idxA - idxB;
        });
      });
    }

    // 3. Skryté sloupce
    if (Array.isArray(cfg.hiddenColumnKeys)) {
      setHiddenColumnKeys(cfg.hiddenColumnKeys);
    } else {
      setHiddenColumnKeys([]);
    }

    // 4. Řazení
    if (cfg.sortKey !== undefined) {
      setSortKey(cfg.sortKey);
      setSortDirection(cfg.sortDirection || null);
    }

    // 5. Podmíněné formátování
    if (Array.isArray(cfg.conditionalFormatting)) {
      setFormattingRules(cfg.conditionalFormatting);
    } else {
      setFormattingRules([]);
    }

    // 6. Pokročilé filtry uložené v pohledu
    if (Array.isArray(cfg.filterRules)) {
      setFilterRules(cfg.filterRules);
    } else {
      setFilterRules([]);
    }

    showToast(`Aktivován pohled "${view.name}"`, "info");
  };

  // Načtení výchozího pohledu při prvním načtení stránky
  useEffect(() => {
    const gridViews = (table.views || []).filter((v) => v.type === "GRID");
    const initial = gridViews.find((v) => v.isDefault) || gridViews[0];
    if (initial && initial.config && Object.keys(initial.config).length > 0) {
      applyView(initial);
    }
  }, []);

  // Otevření modálu pro zveřejnění formuláře nebo podmíněné formátování z URL
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("openShareModal") === "true") {
        setShowIframeModal(true);
      }
      if (params.get("openFormattingModal") === "true") {
        setShowFormattingModal(true);
      }
    }
  }, []);

  // Uložení pravidel podmíněného formátování
  const handleSaveFormattingRules = async (newRules: FormattingRule[]) => {
    setFormattingRules(newRules);
    if (activeViewObj && activeViewObj.id !== "default-grid-view") {
      try {
        const config = {
          ...(activeViewObj.config || {}),
          columnWidths,
          columnOrder: columns.map((c) => c.key),
          hiddenColumnKeys,
          sortKey,
          sortDirection,
          conditionalFormatting: newRules,
        };
        const res = await fetch(`/api/tables/${table.id}/views/${activeViewObj.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ config }),
        });
        if (res.ok) {
          const data = await res.json();
          setTableViews((prev) =>
            prev.map((v) => (v.id === activeViewObj.id ? data.view : v))
          );
        }
      } catch (e) {
        console.error("Chyba při ukládání formátování do pohledu:", e);
      }
    }
    showToast(`Pravidla podmíněného formátování uložena (${newRules.length})`, "success");
  };

  // Zapnutí / vypnutí veřejného formuláře
  const handleTogglePublicForm = async (newStatus: boolean) => {
    setSavingFormShare(true);
    try {
      const res = await fetch(`/api/tables/${table.id}/public-form`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isPublic: newStatus,
          title: formTitle,
          description: formDescription,
          fields: formFields,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setIsFormPublic(data.isPublic);
        if (data.shareToken) {
          setShareToken(data.shareToken);
        }
        showToast(
          newStatus
            ? "Webový formulář byl úspěšně zveřejněn!"
            : "Zveřejnění webového formuláře bylo zrušeno.",
          "success"
        );
      } else {
        showToast(data.error || "Chyba při změně stavu formuláře", "error");
      }
    } catch (err) {
      console.error(err);
      showToast("Chyba spojení se serverem", "error");
    } finally {
      setSavingFormShare(false);
    }
  };

  // Uložení detailního nastavení formuláře (nadpis, popis, pole)
  const handleSaveFormSettings = async () => {
    setSavingFormShare(true);
    try {
      const res = await fetch(`/api/tables/${table.id}/public-form`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isPublic: isFormPublic,
          title: formTitle,
          description: formDescription,
          fields: formFields,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.shareToken) setShareToken(data.shareToken);
        showToast("Nastavení formuláře bylo úspěšně uloženo.", "success");
      } else {
        showToast(data.error || "Chyba při ukládání nastavení", "error");
      }
    } catch (err) {
      console.error(err);
      showToast("Chyba spojení se serverem", "error");
    } finally {
      setSavingFormShare(false);
    }
  };

  // Uložení aktuálního pohledu (Quick Save)
  const handleQuickSaveCurrentView = async () => {
    if (!activeViewObj || activeViewObj.id === "default-grid-view") {
      setSaveViewName(activeViewObj?.name || "Moje zobrazení");
      setSaveViewIsDefault(true);
      setShowSaveViewModal(true);
      setShowViewsDropdown(false);
      return;
    }

    setSavingView(true);
    try {
      const config = {
        ...(activeViewObj.config || {}),
        columnWidths,
        columnOrder: columns.map((c) => c.key),
        hiddenColumnKeys,
        sortKey,
        sortDirection,
        conditionalFormatting: formattingRules,
        filterRules,
      };

      const res = await fetch(`/api/tables/${table.id}/views/${activeViewObj.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      });

      if (res.ok) {
        const data = await res.json();
        setTableViews((prev) =>
          prev.map((v) => (v.id === activeViewObj.id ? data.view : v))
        );
        showToast(`Nastavení pohledu "${activeViewObj.name}" bylo uloženo!`, "success");
      } else {
        showToast("Chyba při ukládání nastavení pohledu.", "error");
      }
    } catch (e) {
      console.error(e);
      showToast("Chyba při komunikaci se serverem.", "error");
    } finally {
      setSavingView(false);
      setShowViewsDropdown(false);
    }
  };

  // Vytvoření / uložení jako nový pohled
  const handleSaveAsNewView = async (viewName: string, isDefault: boolean) => {
    setSavingView(true);
    try {
      const config = {
        columnWidths,
        columnOrder: columns.map((c) => c.key),
        hiddenColumnKeys,
        sortKey,
        sortDirection,
        conditionalFormatting: formattingRules,
        filterRules,
      };

      const res = await fetch(`/api/tables/${table.id}/views`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: viewName,
          type: "GRID",
          isDefault: isDefault,
          config,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const newView = data.view;
        setTableViews((prev) => {
          const list = isDefault ? prev.map((v) => ({ ...v, isDefault: false })) : [...prev];
          return [...list, newView];
        });
        setActiveViewId(newView.id);
        setShowSaveViewModal(false);
        setSaveViewName("");
        showToast(`Pohled "${newView.name}" byl úspěšně uložen!`, "success");
      } else {
        showToast("Chyba při ukládání nového pohledu.", "error");
      }
    } catch (e) {
      console.error(e);
      showToast("Chyba při komunikaci se serverem.", "error");
    } finally {
      setSavingView(false);
    }
  };

  // Smazání vlastního pohledu
  const handleDeleteView = async (viewId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const viewToDelete = tableViews.find((v) => v.id === viewId);
    if (!viewToDelete) return;
    const isConfirmed = await confirm({
      title: `Smazat pohled "${viewToDelete.name}"?`,
      message: `Opravdu si přejete smazat tento pohled?`,
      confirmText: "Smazat pohled",
      variant: "danger",
    });
    if (!isConfirmed) return;

    try {
      const res = await fetch(`/api/tables/${table.id}/views/${viewId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        const remaining = tableViews.filter((v) => v.id !== viewId);
        setTableViews(remaining);
        if (activeViewId === viewId) {
          const next = remaining.find((v) => v.isDefault) || remaining[0];
          if (next) applyView(next);
        }
        showToast("Pohled byl smazán.", "info");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Vyhodnocení stylů podmíněného formátování pro daný záznam
  const getFormattingStyles = (record: RecordItem) => {
    if (!formattingRules || formattingRules.length === 0) {
      return { rowStyle: undefined, cellStyles: {} };
    }

    const data = (record.data || {}) as Record<string, any>;
    let rowStyle: React.CSSProperties | undefined = undefined;
    const cellStyles: Record<string, React.CSSProperties> = {};

    for (const rule of formattingRules) {
      const rawVal = data[rule.fieldKey];
      const strVal = rawVal !== null && rawVal !== undefined ? String(rawVal).trim().toLowerCase() : "";
      const targetVal = (rule.value || "").trim().toLowerCase();

      let matches = false;
      switch (rule.operator) {
        case "EQUALS":
          matches = strVal === targetVal;
          break;
        case "NOT_EQUALS":
          matches = strVal !== targetVal;
          break;
        case "CONTAINS":
          matches = strVal.includes(targetVal);
          break;
        case "NOT_CONTAINS":
          matches = !strVal.includes(targetVal);
          break;
        case "GREATER_THAN": {
          const numA = parseFloat(strVal.replace(/[^0-9.-]/g, ""));
          const numB = parseFloat(targetVal.replace(/[^0-9.-]/g, ""));
          matches = !isNaN(numA) && !isNaN(numB) && numA > numB;
          break;
        }
        case "LESS_THAN": {
          const numA = parseFloat(strVal.replace(/[^0-9.-]/g, ""));
          const numB = parseFloat(targetVal.replace(/[^0-9.-]/g, ""));
          matches = !isNaN(numA) && !isNaN(numB) && numA < numB;
          break;
        }
        case "IS_EMPTY":
          matches = rawVal === null || rawVal === undefined || strVal === "";
          break;
        case "IS_NOT_EMPTY":
          matches = rawVal !== null && rawVal !== undefined && strVal !== "";
          break;
      }

      if (matches) {
        const preset = FORMATTING_PRESETS[rule.color] || FORMATTING_PRESETS.green;
        const style: React.CSSProperties = {
          backgroundColor: preset.bg,
          color: preset.text,
          fontWeight: rule.isBold ? "bold" : undefined,
          textDecoration: rule.isStrikethrough ? "line-through" : undefined,
        };

        if (rule.target === "ROW") {
          rowStyle = { ...(rowStyle || {}), ...style };
        } else if (rule.target === "CELL") {
          const colKey = rule.targetFieldKey || rule.fieldKey;
          cellStyles[colKey] = { ...(cellStyles[colKey] || {}), ...style };
        }
      }
    }

    return { rowStyle, cellStyles };
  };

  const visibleColumns = useMemo(() => {
    return columns.filter((c) => !hiddenColumnKeys.includes(c.key));
  }, [columns, hiddenColumnKeys]);

  useEffect(() => {
    if (table.automations && table.automations.length >= 0) {
      setAutomations(table.automations);
      return;
    }
    const loadAutomations = async () => {
      try {
        const res = await fetch(`/api/tables/${table.id}/automations`);
        if (res.ok) {
          const data = await res.json();
          setAutomations(data.automations || []);
        }
      } catch (err) {
        console.error("Chyba při načítání automatizací:", err);
      }
    };
    loadAutomations();
  }, [table.id, table.automations]);

  const handleExecuteManualAutomation = async (auto: any) => {
    if (selectedRecordIds.length === 0) {
      showToast("Nejprve zaškrtněte v tabulce alespoň jeden řádek pro spuštění workflow.", "info");
      return;
    }

    setExecutingAutomationId(auto.id);
    try {
      const res = await fetch(`/api/automations/${auto.id}/execute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recordIds: selectedRecordIds,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.skippedCount > 0 && data.successCount === 0) {
          showToast(data.message || `Podmínky workflow "${auto.name}" nebyly u vybraných záznamů splněny.`, "info");
        } else {
          showToast(data.message || `Workflow "${auto.name}" proběhlo úspěšně!`, "success");
        }
        const recRes = await fetch(`/api/tables/${table.id}/records`);
        if (recRes.ok) {
          const rData = await recRes.json();
          setRecords(rData.records || []);
        }
      } else {
        showToast(data.error || "Chyba při spouštění workflow.", "error");
      }
    } catch (e) {
      console.error(e);
      showToast("Chyba při komunikaci se serverem.", "error");
    } finally {
      setExecutingAutomationId(null);
    }
  };
  // Dynamické Widgety nad tabulkou (KPI Cards / Summary)
  const initialWidgets: MetricWidget[] = useMemo(() => {
    const defaultView = table.views?.find((v) => v.isDefault) || table.views?.[0];
    const savedWidgets =
      defaultView?.config &&
        typeof defaultView.config === "object" &&
        "widgets" in defaultView.config
        ? (defaultView.config as { widgets?: MetricWidget[] }).widgets
        : undefined;

    if (Array.isArray(savedWidgets) && savedWidgets.length > 0) {
      // Ignorovat dříve automaticky vkládané demo widgety "NOVÉ" a "ODESLÁNO"
      const userWidgets = savedWidgets.filter(
        (w) => w.id !== "widget-nove" && w.id !== "widget-odeslano"
      );
      return userWidgets;
    }

    // Výchozí stav: žádné widgety
    return [];
  }, [table.views]);

  const [widgets, setWidgets] = useState<MetricWidget[]>(initialWidgets);
  const [isWidgetsCollapsed, setIsWidgetsCollapsed] = useState(
    () => initialWidgets.length === 0
  );

  // Na mobilu sbalit widgety, aby zbylo co nejvíc místa na samotnou tabulku
  useEffect(() => {
    if (window.matchMedia("(max-width: 767px)").matches) {
      setIsWidgetsCollapsed(true);
    }
  }, []);
  const [draggedWidgetId, setDraggedWidgetId] = useState<string | null>(null);
  const [isWidgetModalOpen, setIsWidgetModalOpen] = useState(false);
  const [editingWidget, setEditingWidget] = useState<MetricWidget | null>(null);
  const [showApiModal, setShowApiModal] = useState(false);

  const saveWidgetsToBackend = async (newWidgets: MetricWidget[]) => {
    setWidgets(newWidgets);
    try {
      await fetch(`/api/tables/${table.id}/widgets`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ widgets: newWidgets }),
      });
    } catch (err) {
      console.error("Failed to save widgets", err);
    }
  };
  const handleSaveWidget = (savedWidget: MetricWidget) => {
    const exists = widgets.some((w) => w.id === savedWidget.id);
    const updated = exists
      ? widgets.map((w) => (w.id === savedWidget.id ? savedWidget : w))
      : [...widgets, savedWidget];
    setIsWidgetsCollapsed(false);
    saveWidgetsToBackend(updated);
  };
  const handleDeleteWidget = (widgetId: string) => {
    const updated = widgets.filter((w) => w.id !== widgetId);
    saveWidgetsToBackend(updated);
  };
  const handleMoveWidget = (index: number, direction: "left" | "right") => {
    const targetIdx = direction === "left" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= widgets.length) return;
    const updated = [...widgets];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIdx, 0, moved);
    saveWidgetsToBackend(updated);
  };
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
      .map((r) => Number(r.data[widget.targetColumnKey!]))
      .filter((n) => !isNaN(n));

    if (numbers.length === 0) {
      return {
        formatted: isCurrency ? "0 Kč" : "0",
        rawNumber: 0,
        isCurrency: !!isCurrency,
      };
    }

    let result = 0;
    if (widget.aggregation === "SUM") {
      result = numbers.reduce((a, b) => a + b, 0);
    } else if (widget.aggregation === "AVG") {
      result = Math.round(numbers.reduce((a, b) => a + b, 0) / numbers.length);
    } else if (widget.aggregation === "MIN") {
      result = Math.min(...numbers);
    } else if (widget.aggregation === "MAX") {
      result = Math.max(...numbers);
    }

    return {
      formatted: isCurrency ? formatCurrency(result) : result.toLocaleString("cs-CZ"),
      rawNumber: result,
      isCurrency: !!isCurrency,
    };
  };

  const calculateWidgetValue = (widget: MetricWidget) => {
    return getWidgetData(widget).formatted;
  };
  const handleWidgetClick = (widget: MetricWidget) => {
    if (getWidgetFilterRules(widget).length === 0) return;
    setActiveWidgetFilterId((current) => current === widget.id ? null : widget.id);
    setPageIndex(1);
  };
  // Řazení a Filtrování
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc" | null>(null);
  const [globalSearch, setGlobalSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [columnFilters, setColumnFilters] = useState<Record<string, string>>({});
  const [activeWidgetFilterId, setActiveWidgetFilterId] = useState<string | null>(null);
  const [showColumnFilters, setShowColumnFilters] = useState(true);
  const [filterRules, setFilterRules] = useState<FilterRule[]>([]);
  const [showFilterModal, setShowFilterModal] = useState(false);

  // Sledování změn (Dirty state) a hromadné ukládání
  const [originalRecords, setOriginalRecords] = useState<RecordItem[]>(table.records);
  const [dirtyChanges, setDirtyChanges] = useState<Record<string, Record<string, unknown>>>({});
  const [savingBatch, setSavingBatch] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState(false);

  // Varování před opuštěním stránky při neuložených změnách
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (Object.keys(dirtyChanges).length > 0) {
        e.preventDefault();
        e.returnValue = "";
      }
    };    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirtyChanges]);

  // Modály a rozbalovací nabídky
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showAddColumnModal, setShowAddColumnModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showIframeModal, setShowIframeModal] = useState(false);
  const [showOcrModal, setShowOcrModal] = useState(false);
  const [showImportDropdown, setShowImportDropdown] = useState(false);
  const [showExportDropdown, setShowExportDropdown] = useState(false);

  // Stavy pro nový sloupec
  const [newColLabel, setNewColLabel] = useState("");
  const [newColKey, setNewColKey] = useState("");
  const [isNewColKeyManual, setIsNewColKeyManual] = useState(false);
  const [newColType, setNewColType] = useState("TEXT");
  const [newColRequired, setNewColRequired] = useState(false);

  // Stavy pro Excel import
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  // Stavy pro OCR faktur
  const [ocrFile, setOcrFile] = useState<File | null>(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrResult, setOcrResult] = useState<{
    supplier: string;
    ico: string;
    dic: string;
    invoiceNumber: string;
    variableSymbol: string;
    issueDate: string;
    dueDate: string;
    totalAmount: number;
    currency: string;
    bankAccount: string;
  } | null>(null);

  // Zkopírování iframe kódu
  const [copied, setCopied] = useState(false);

  // Přepínání řazení
  const handleSort = (key: string) => {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDirection("asc");
    } else if (sortDirection === "asc") {
      setSortDirection("desc");
    } else {
      setSortKey(null);
      setSortDirection(null);
    }
  };
  // Collator pro bleskové řazení v češtině (instanciován pouze 1x pro maximální výkon)
  const czechCollator = useMemo(
    () => new Intl.Collator("cs", { sensitivity: "base", numeric: true }),
    []
  );

  // Optimalizované jedno-průchodové filtrování a řazení záznamů
  const filteredAndSortedRecords = useMemo(() => {
    const qGlobal = globalSearch.toLowerCase().trim();
    const hasGlobal = qGlobal.length > 0;
    const hasStatus = statusFilter !== "ALL";

    // O(1) hash mapa pro sloupce
    const colMap = new Map(columns.map((c) => [c.key, c]));

    const activeColFilters = Object.entries(columnFilters)
      .filter(([_, v]) => v && v !== "ALL")
      .map(([k, v]) => ({
        key: k,
        rawVal: v,
        query: v.toLowerCase().trim(),
        col: colMap.get(k),
      }));

    const hasColFilters = activeColFilters.length > 0;
    const hasFilterRules = filterRules.length > 0;
    const activeWidgetFilter = widgets.find((widget) => widget.id === activeWidgetFilterId);

    let result = records;

    // 1-4. Jednoprůchodové filtrování bez zbytečné alokace mezilehlých polí
    if (hasGlobal || hasStatus || hasColFilters || hasFilterRules) {
      result = records.filter((r) => {
        const data = r.data || {};

        // 0. Pokročilá pravidla filtrů (např. stav ≠ Jiné, obsahuje, atd.)
        if (hasFilterRules) {
          for (let i = 0; i < filterRules.length; i++) {
            const rule = filterRules[i];
            const rawVal = data[rule.fieldKey];
            const valStr = rawVal !== undefined && rawVal !== null ? String(rawVal).trim() : "";
            const targetVal = (rule.value || "").trim();

            switch (rule.operator) {
              case "EQUALS":
                if (valStr.toLowerCase() !== targetVal.toLowerCase()) return false;
                break;
              case "NOT_EQUALS":
                if (valStr.toLowerCase() === targetVal.toLowerCase()) return false;
                break;
              case "CONTAINS":
                if (!valStr.toLowerCase().includes(targetVal.toLowerCase())) return false;
                break;
              case "NOT_CONTAINS":
                if (valStr.toLowerCase().includes(targetVal.toLowerCase())) return false;
                break;
              case "STARTS_WITH":
                if (!valStr.toLowerCase().startsWith(targetVal.toLowerCase())) return false;
                break;
              case "GREATER_THAN": {
                const numVal = parseFloat(valStr.replace(/\s+/g, "").replace(",", "."));
                const numTarget = parseFloat(targetVal.replace(/\s+/g, "").replace(",", "."));
                if (isNaN(numVal) || isNaN(numTarget) || numVal <= numTarget) return false;
                break;
              }
              case "LESS_THAN": {
                const numVal = parseFloat(valStr.replace(/\s+/g, "").replace(",", "."));
                const numTarget = parseFloat(targetVal.replace(/\s+/g, "").replace(",", "."));
                if (isNaN(numVal) || isNaN(numTarget) || numVal >= numTarget) return false;
                break;
              }
              case "IS_EMPTY":
                if (valStr !== "") return false;
                break;
              case "IS_NOT_EMPTY":
                if (valStr === "") return false;
                break;
            }
          }
        }

        // 1. Fulltextové vyhledávání přes hodnoty
        if (hasGlobal) {
          let matches = false;
          const vals = Object.values(data);
          for (let i = 0; i < vals.length; i++) {
            const val = vals[i];
            if (val !== null && val !== undefined && String(val).toLowerCase().includes(qGlobal)) {
              matches = true;
              break;
            }
          }
          if (!matches) return false;
        }

        // 2. Filtr podle stavu
        if (hasStatus) {
          let matchesStatus = false;
          const vals = Object.values(data);
          for (let i = 0; i < vals.length; i++) {
            if (String(vals[i]) === statusFilter) {
              matchesStatus = true;
              break;
            }
          }
          if (!matchesStatus) return false;
        }

        // 3. Sloupcové filtry
        if (hasColFilters) {
          for (let i = 0; i < activeColFilters.length; i++) {
            const { key, rawVal, query, col } = activeColFilters[i];
            const val = data[key];
            if (val === undefined || val === null || val === "") return false;

            if (col?.type === "CHECKBOX") {
              if (rawVal === "TRUE" && !val) return false;
              if (rawVal === "FALSE" && !!val) return false;
              continue;
            }

            if (col?.type === "SELECT") {
              if (String(val) !== rawVal) return false;
              continue;
            }

            if (col?.type === "DATE") {
              const czech = formatCzechDate(val);
              if (
                !String(val).toLowerCase().includes(query) &&
                !czech.toLowerCase().includes(query)
              ) {
                return false;
              }
              continue;
            }

            if (!String(val).toLowerCase().includes(query)) {
              return false;
            }
          }
        }

        return true;
      });
    }

    if (activeWidgetFilter) {
      result = applyWidgetFilter(result, activeWidgetFilter);
    }

    // 4. Řazení
    if (sortKey && sortDirection) {
      const col = colMap.get(sortKey);
      const isAsc = sortDirection === "asc";
      const isNum = col?.type === "NUMBER" || col?.type === "CURRENCY";
      const isDate = col?.type === "DATE";

      result = [...result].sort((a, b) => {
        const valA = a.data?.[sortKey];
        const valB = b.data?.[sortKey];

        if (valA === valB) return 0;
        if (valA === undefined || valA === null || valA === "") return 1;
        if (valB === undefined || valB === null || valB === "") return -1;

        if (isNum) {
          const numA = Number(valA);
          const numB = Number(valB);
          return isAsc ? numA - numB : numB - numA;
        }

        if (isDate) {
          const dateA = valA ? parseCzechDateToIso(String(valA)) : "";
          const dateB = valB ? parseCzechDateToIso(String(valB)) : "";
          return isAsc ? dateA.localeCompare(dateB) : dateB.localeCompare(dateA);
        }

        const strA = String(valA);
        const strB = String(valB);
        return isAsc
          ? czechCollator.compare(strA, strB)
          : czechCollator.compare(strB, strA);
      });
    }

    return result;
  }, [records, globalSearch, statusFilter, columnFilters, filterRules, sortKey, sortDirection, columns, czechCollator, widgets, activeWidgetFilterId]);

  // Přidání nového řádku
  const handleAddRow = async () => {
    if (!userPermissions.canCreate) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/tables/${table.id}/records`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: {} }),
      });
      const resData = await res.json();
      if (res.ok) {
        setRecords([resData.record, ...records]);
        setOriginalRecords([resData.record, ...originalRecords]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };
  // Sledování změn v buňkách (Dirty state)
  const handleCellChange = (recordId: string, columnKey: string, newValue: unknown) => {
    if (!userPermissions.canUpdate) return;
    // 1. Okamžitá plynulá aktualizace v UI
    setRecords((prev) =>
      prev.map((r) =>
        r.id === recordId ? { ...r, data: { ...r.data, [columnKey]: newValue } } : r
      )
    );

    // 2. Evidence neuložené změny
    setDirtyChanges((prev) => {
      const rowChanges = { ...(prev[recordId] || {}) };
      const orig = originalRecords.find((r) => r.id === recordId);

      if (orig && orig.data[columnKey] === newValue) {
        delete rowChanges[columnKey];
      } else {
        rowChanges[columnKey] = newValue;
      }

      if (Object.keys(rowChanges).length === 0) {
        const next = { ...prev };
        delete next[recordId];
        return next;
      }

      return { ...prev, [recordId]: rowChanges };
    });
  };
  // Hromadné uložení všech rozpracovaných změn
  const handleSaveBatch = async () => {
    const dirtyRecordIds = Object.keys(dirtyChanges);
    if (dirtyRecordIds.length === 0) return;

    setSavingBatch(true);
    try {
      const updates = dirtyRecordIds.map((id) => ({
        id,
        data: dirtyChanges[id],
      }));

      const res = await fetch(`/api/tables/${table.id}/records`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates }),
      });

      if (res.ok) {
        setOriginalRecords(records);
        setDirtyChanges({});
        setSaveSuccessMsg(true);
        showToast("Změny byly úspěšně uloženy do databáze.", "success");
        setTimeout(() => setSaveSuccessMsg(false), 3000);
      } else {
        showToast("Chyba při ukládání změn do databáze.", "error");
      }
    } catch (e) {
      console.error(e);
      showToast("Chyba spojení se serverem při ukládání.", "error");
    } finally {
      setSavingBatch(false);
    }
  };
  // Zahodit všechny neuložené změny
  const handleDiscardChanges = async () => {
    const isConfirmed = await confirm({
      title: "Zahodit změny?",
      message: "Opravdu chcete zahodit všechny neuložené změny v tabulce?",
      confirmText: "Zahodit změny",
      variant: "warning",
    });
    if (!isConfirmed) return;
    setRecords(originalRecords);
    setDirtyChanges({});
  };

  // Globální klávesové zkratky pro power-users (Ctrl+S, Ctrl+F, Ctrl+N, Ctrl+E, Esc, ?)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName.toLowerCase();
      const isInputFocused =
        activeTag === "input" || activeTag === "textarea" || activeTag === "select";

      // 1. Uložení rozpracovaných změn přes Ctrl+S / Cmd+S
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (Object.keys(dirtyChanges).length > 0) {
          handleSaveBatch();
        }
        return;
      }

      // 2. Rychlé vyhledávání přes Ctrl+F / Cmd+F nebo "/" pokud nejsme v inputu
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (!isInputFocused && e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      // 3. Nový řádek přes Ctrl+N / Cmd+N
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        handleAddRow();
        return;
      }

      // 4. Rychlý export do Excelu přes Ctrl+E / Cmd+E
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "e") {
        e.preventDefault();
        handleExportExcel();
        return;
      }

      // 5. Klávesa Escape pro zrušení výběru, vyčištění hledání nebo zavření oken
      if (e.key === "Escape") {
        if (globalSearch) {
          setGlobalSearch("");
        } else if (selectedRecordIds.length > 0) {
          setSelectedRecordIds([]);
        }
        setShowImportDropdown(false);
        setShowExportDropdown(false);
        setShowShortcutsModal(false);
      }

      // 6. Nápověda klávesových zkratek a Centrum nápovědy přes "?" nebo "F1" (mimo input)
      if (!isInputFocused && (e.key === "?" || e.key === "F1")) {
        e.preventDefault();
        setShowHelpModal((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dirtyChanges, globalSearch, selectedRecordIds]);
  // Smazání řádku
  const handleDeleteRow = async (recordId: string) => {
    const isConfirmed = await confirm({
      title: "Smazat záznam?",
      message: "Opravdu si přejete smazat tento řádek? Tato akce je nevratná.",
      confirmText: "Smazat",
      variant: "danger",
    });
    if (!isConfirmed) return;
    setRecords((prev) => prev.filter((r) => r.id !== recordId));
    if (selectedRecordId === recordId) setSelectedRecordId(null);
    try {
      await fetch(`/api/records/${recordId}`, { method: "DELETE" });
    } catch (e) {
      console.error(e);
    }
  };
  // Duplikace záznamu
  const handleDuplicateRow = async (recordId: string) => {
    const src = records.find((r) => r.id === recordId);
    if (!src) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/tables/${table.id}/records`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: { ...src.data } }),
      });
      const data = await res.json();
      if (res.ok) {
        setRecords([data.record, ...records]);
        setOriginalRecords([data.record, ...originalRecords]);
        setSelectedRecordId(data.record.id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };
  // Přepínání výběru jednotlivého řádku
  const handleToggleSelectRecord = (recordId: string) => {
    setSelectedRecordIds((prev) => {
      const exists = prev.includes(recordId);
      const next = exists ? prev.filter((id) => id !== recordId) : [...prev, recordId];
      setSelectedRecordId(next.length === 1 ? next[0] : next.length > 1 ? next[next.length - 1] : null);
      return next;
    });
  };
  // Přepínání výběru všech řádků na aktuální stránce
  const handleToggleSelectAll = () => {
    const currentPageIds = paginatedRecords.map((r) => r.id);
    const allSelected =
      currentPageIds.length > 0 &&
      currentPageIds.every((id) => selectedRecordIds.includes(id));

    if (allSelected) {
      setSelectedRecordIds((prev) => prev.filter((id) => !currentPageIds.includes(id)));
      setSelectedRecordId(null);
    } else {
      const combined = Array.from(new Set([...selectedRecordIds, ...currentPageIds]));
      setSelectedRecordIds(combined);
      setSelectedRecordId(combined[0] || null);
    }
  };
  // Kliknutí na řádek (výběr / multiselect se Shift/Ctrl)
  const handleRowClick = (record: RecordItem, e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (
      target.tagName === "INPUT" ||
      target.tagName === "SELECT" ||
      target.tagName === "A" ||
      target.tagName === "BUTTON"
    ) {
      return;
    }

    if (e.shiftKey || e.ctrlKey || e.metaKey) {
      handleToggleSelectRecord(record.id);
    } else {
      setSelectedRecordIds([record.id]);
      setSelectedRecordId(record.id);
    }
  };
  // Dvojklik na řádek pro otevření detailního formuláře
  const handleRowDoubleClick = (record: RecordItem) => {
    setSelectedRecordForDetail(record);
    setIsDetailModalOpen(true);
  };
  // Hromadné smazání vybraných řádků
  const handleDeleteSelected = async () => {
    if (!userPermissions.canDelete) return;
    const count = selectedRecordIds.length;
    if (count === 0) return;
    const isConfirmed = await confirm({
      title: `Smazat ${count} vybraných záznamů?`,
      message: `Opravdu chcete smazat ${count} vybraných záznamů? Tato akce je nevratná.`,
      confirmText: `Smazat ${count} záznamů`,
      variant: "danger",
    });
    if (!isConfirmed) return;

    try {
      setLoading(true);
      const res = await fetch(`/api/tables/${table.id}/records`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recordIds: selectedRecordIds }),
      });

      if (res.ok) {
        setRecords((prev) => prev.filter((r) => !selectedRecordIds.includes(r.id)));
        setOriginalRecords((prev) => prev.filter((r) => !selectedRecordIds.includes(r.id)));
        setSelectedRecordIds([]);
        setSelectedRecordId(null);
      }
    } catch (err) {
      console.error("Bulk delete failed", err);
    } finally {
      setLoading(false);
    }
  };
  // Hromadná duplikace vybraných řádků
  const handleDuplicateSelected = async () => {
    if (selectedRecordIds.length === 0) return;
    try {
      setLoading(true);
      const toDuplicate = records.filter((r) => selectedRecordIds.includes(r.id));
      for (const rec of toDuplicate) {
        const res = await fetch(`/api/tables/${table.id}/records`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: { ...rec.data } }),
        });
        const resJson = await res.json();
        if (res.ok && resJson.record) {
          setRecords((prev) => [resJson.record, ...prev]);
          setOriginalRecords((prev) => [resJson.record, ...prev]);
        }
      }
      setSelectedRecordIds([]);
      setSelectedRecordId(null);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };
  // Hromadná úprava hodnoty vybraného sloupce
  const handleBulkEditApply = async (columnKey: string, value: unknown) => {
    if (selectedRecordIds.length === 0) return;
    const updates = selectedRecordIds.map((id) => ({
      id,
      data: { [columnKey]: value },
    }));

    const res = await fetch(`/api/tables/${table.id}/records`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ updates }),
    });

    if (res.ok) {
      setRecords((prev) =>
        prev.map((r) =>
          selectedRecordIds.includes(r.id)
            ? { ...r, data: { ...r.data, [columnKey]: value } }
            : r
        )
      );
      setOriginalRecords((prev) =>
        prev.map((r) =>
          selectedRecordIds.includes(r.id)
            ? { ...r, data: { ...r.data, [columnKey]: value } }
            : r
        )
      );
      setSaveSuccessMsg(true);
      setTimeout(() => setSaveSuccessMsg(false), 3000);
    } else {
      throw new Error("Chyba při hromadném ukládání");
    }
  };
  // Uložení změn z detailního modálního okna záznamu
  const handleSaveRecordFromModal = async (
    recordId: string,
    updatedData: Record<string, unknown>
  ) => {
    const res = await fetch(`/api/records/${recordId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: updatedData }),
    });
    if (res.ok) {
      const resJson = await res.json();
      const updated = resJson.record;
      setRecords((prev) => prev.map((r) => (r.id === recordId ? updated : r)));
      setOriginalRecords((prev) => prev.map((r) => (r.id === recordId ? updated : r)));
      setDirtyChanges((prev) => {
        const next = { ...prev };
        delete next[recordId];
        return next;
      });
      setSaveSuccessMsg(true);
      setTimeout(() => setSaveSuccessMsg(false), 3000);
    } else {
      throw new Error("Chyba při ukládání záznamu.");
    }
  };
  // Přidání nového sloupce
  const handleCreateColumn = async (newCol: { label: string; key: string; type: string; required: boolean }) => {
    try {
      const res = await fetch(`/api/tables/${table.id}/columns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: newCol.label,
          key: newCol.key.trim() || undefined,
          type: newCol.type,
          isRequired: newCol.required,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setColumns([...columns, data.column]);
        setShowAddColumnModal(false);
        showToast("Sloupec byl úspěšně vytvořen!", "success");
      }
    } catch (e) {
      console.error(e);
      showToast("Chyba při vytváření sloupce", "error");
    }
  };
  // Bezpečná úprava hodnoty pro Excel (limit buňky v Excelu je 32 767 znaků)
  const sanitizeForExport = (val: unknown): unknown => {
    if (val === null || val === undefined) return "";
    if (typeof val === "boolean" || typeof val === "number") return val;
    if (typeof val === "string") {
      // Base64 obrázek nebo dlouhý data URL
      if (val.startsWith("data:") && val.length > 500) {
        return "[Obrázek / Příloha]";
      }
      if (val.length > 32000) {
        return val.slice(0, 32000) + "... [zkráceno]";
      }
      return val;
    }
    if (typeof val === "object") {
      const str = JSON.stringify(val);
      if (str.length > 32000) {
        return str.slice(0, 32000) + "... [zkráceno]";
      }
      return str;
    }
    return String(val);
  };
  // Export do Excelu (.xlsx)
  const handleExportExcel = () => {
    try {
      const targetRecords =
        selectedRecordIds.length > 0
          ? records.filter((r) => selectedRecordIds.includes(r.id))
          : filteredAndSortedRecords;

      const exportData = targetRecords.map((r) => {
        const row: Record<string, unknown> = {};
        visibleColumns.forEach((col) => {
          const rawVal = r.data[col.key];
          if (col.type === "DATE") {
            row[col.label] = formatCzechDate(rawVal) || "";
          } else if (col.type === "CHECKBOX") {
            row[col.label] = rawVal ? "Ano" : "Ne";
          } else {
            row[col.label] = sanitizeForExport(rawVal);
          }
        });
        return row;
      });

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      const safeSheetName = (table.name || "List 1").replace(/[\\/?*[\]:]/g, "_").slice(0, 31);
      XLSX.utils.book_append_sheet(workbook, worksheet, safeSheetName);
      XLSX.writeFile(workbook, `${table.name || "export"}_export.xlsx`);
      showToast(`Úspěšně exportováno ${targetRecords.length} záznamů do Excelu (.xlsx)!`, "success");
    } catch (err: any) {
      console.error("Excel export error:", err);
      showToast(err?.message || "Chyba při exportu do Excelu.", "error");
    }
  };
  // Export do CSV s UTF-8 BOM pro českou diakritiku v Excelu
  const handleExportCsv = () => {
    try {
      const targetRecords =
        selectedRecordIds.length > 0
          ? records.filter((r) => selectedRecordIds.includes(r.id))
          : filteredAndSortedRecords;

      const exportData = targetRecords.map((r) => {
        const row: Record<string, unknown> = {};
        visibleColumns.forEach((col) => {
          const rawVal = r.data[col.key];
          if (col.type === "DATE") {
            row[col.label] = formatCzechDate(rawVal) || "";
          } else if (col.type === "CHECKBOX") {
            row[col.label] = rawVal ? "Ano" : "Ne";
          } else {
            row[col.label] = sanitizeForExport(rawVal);
          }
        });
        return row;
      });

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const csvOutput = XLSX.utils.sheet_to_csv(worksheet);
      const blob = new Blob(["\uFEFF" + csvOutput], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${table.name || "export"}_export.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast(`Úspěšně exportováno ${targetRecords.length} záznamů do CSV!`, "success");
    } catch (err: any) {
      console.error("CSV export error:", err);
      showToast(err?.message || "Chyba při exportu do CSV.", "error");
    }
  };
  // Import z Excelu
  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFile) return;

    setImporting(true);
    setImportMsg(null);

    const formData = new FormData();
    formData.append("file", importFile);

    try {
      const res = await fetch(`/api/tables/${table.id}/import`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        setImportMsg(data.message);
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } else {
        setImportMsg(data.error || "Chyba při importu");
      }
    } catch (err: unknown) {
      setImportMsg(err instanceof Error ? err.message : "Chyba");
    } finally {
      setImporting(false);
    }
  };
  // OCR Vytěžení faktury
  const handleOcrUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ocrFile) return;

    setOcrLoading(true);
    const formData = new FormData();
    formData.append("file", ocrFile);

    try {
      const res = await fetch("/api/ocr/invoice", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        setOcrResult(data.invoice);
        showToast("Faktura byla úspěšně vytěžena přes AI OCR!", "success");
      } else {
        showToast(data.error || "Chyba při OCR vytěžování", "error");
      }
    } catch (err) {
      console.error(err);
      showToast("Chyba při nahrávání faktury", "error");
    } finally {
      setOcrLoading(false);
    }
  };
  // Uložení vytěžené faktury do tabulky
  const handleSaveOcrRecord = async (extracted: ExtractedInvoiceData) => {
    // Namapování vytěžených dat na existující sloupce tabulky
    const rowData: Record<string, unknown> = {};

    for (const col of columns) {
      const labelLower = col.label.toLowerCase();
      const keyLower = col.key.toLowerCase();

      if (labelLower.includes("dodavatel") || keyLower.includes("supplier") || col.isPrimary) {
        rowData[col.key] = extracted.supplier || extracted.invoiceNumber;
      } else if (labelLower.includes("číslo") || labelLower.includes("doklad") || keyLower.includes("inv")) {
        rowData[col.key] = extracted.invoiceNumber;
      } else if (labelLower.includes("ičo") || labelLower.includes("ič") || keyLower.includes("ico")) {
        rowData[col.key] = extracted.ico;
      } else if (labelLower.includes("dič") || labelLower.includes("dic") || keyLower.includes("vat")) {
        rowData[col.key] = extracted.dic;
      } else if (labelLower.includes("částka") || labelLower.includes("cena") || col.type === "CURRENCY") {
        rowData[col.key] = extracted.totalAmount;
      } else if (labelLower.includes("splatnost") || keyLower.includes("due")) {
        rowData[col.key] = extracted.dueDate;
      } else if (labelLower.includes("vystavení") || keyLower.includes("issue")) {
        rowData[col.key] = extracted.issueDate;
      } else if (labelLower.includes("variabilní") || keyLower.includes("vs")) {
        rowData[col.key] = extracted.variableSymbol;
      } else if (labelLower.includes("účet") || labelLower.includes("iban") || keyLower.includes("account")) {
        rowData[col.key] = extracted.bankAccount;
      } else if (col.type === "SELECT") {
        rowData[col.key] = "K úhradě";
      }
    }

    try {
      const res = await fetch(`/api/tables/${table.id}/records`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: rowData }),
      });
      const data = await res.json();
      if (res.ok) {
        setRecords([data.record, ...records]);
        setShowOcrModal(false);
        showToast("Záznam z vytěžené faktury byl úspěšně uložen!", "success");
      }
    } catch (e) {
      console.error(e);
      showToast("Chyba při ukládání záznamu", "error");
    }
  };

  // Výpočet patičkových součtů nad vyfiltrovanou množinou
  const calculateFooter = (col: Column) => {
    if (col.type !== "NUMBER" && col.type !== "CURRENCY") {
      return null;
    }
    const numbers = filteredAndSortedRecords
      .map((r) => Number(r.data[col.key]))
      .filter((n) => !isNaN(n) && n !== 0);

    const sum = numbers.reduce((acc, curr) => acc + curr, 0);
    const avg = numbers.length > 0 ? sum / numbers.length : 0;

    return {
      sum: col.type === "CURRENCY" ? formatCurrency(sum) : sum.toLocaleString("cs-CZ"),
      avg: col.type === "CURRENCY" ? formatCurrency(avg) : Math.round(avg).toLocaleString("cs-CZ"),
    };
  };

  const selectColumn = columns.find((c) => c.type === "SELECT");
  const selectOptions = Array.isArray(selectColumn?.config?.options)
    ? (selectColumn?.config?.options as { id: string; label: string }[])
    : [];

  // Počet aktivních filtrů
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (globalSearch.trim()) count++;
    if (statusFilter !== "ALL") count++;
    count += Object.values(columnFilters).filter((v) => v && v !== "ALL").length;
    if (activeWidgetFilterId && widgets.some((widget) =>
      widget.id === activeWidgetFilterId && getWidgetFilterRules(widget).length > 0
    )) count++;
    return count;
  }, [globalSearch, statusFilter, columnFilters, activeWidgetFilterId, widgets]);

  // Stránkování (Pagination)
  const totalRows = filteredAndSortedRecords.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));

  const paginatedRecords = useMemo(() => {
    const start = (pageIndex - 1) * pageSize;
    return filteredAndSortedRecords.slice(start, start + pageSize);
  }, [filteredAndSortedRecords, pageIndex, pageSize]);

  return (
    <div className="flex-1 flex flex-col h-full bg-[#f8fafc] overflow-hidden relative">
      {/* 1. TOP KPI STATUS SUMMARY CARDS / DYNAMICKÉ WIDGETY */}
      <TableWidgetsBar
        widgets={widgets}
        isWidgetsCollapsed={isWidgetsCollapsed}
        activeWidgetFilterId={activeWidgetFilterId}
        columns={columns}
        records={records}
        onWidgetClick={handleWidgetClick}
        onMoveWidget={handleMoveWidget}
        onReorderWidgets={saveWidgetsToBackend}
        onEditWidget={(w) => {
          setEditingWidget(w);
          setIsWidgetModalOpen(true);
        }}
        onDeleteWidget={handleDeleteWidget}
        onAddWidget={() => {
          setEditingWidget(null);
          setIsWidgetModalOpen(true);
        }}
        onCollapse={() => setIsWidgetsCollapsed(true)}
        onToast={showToast}
      />

      {/* 2. ACTION TOOLBAR */}
      <TableToolbar
        userPermissions={userPermissions}
        loading={loading}
        table={table}
        workspaceSlug={workspaceSlug}
        appId={appId}
        columns={columns}
        visibleColumns={visibleColumns}
        records={records}
        selectedRecordIds={selectedRecordIds}
        activeView={activeView}
        tableViews={tableViews}
        activeViewId={activeViewId}
        activeViewObj={activeViewObj}
        savingView={savingView}
        activeFilterCount={activeFilterCount}
        showColumnFilters={showColumnFilters}
        globalSearch={globalSearch}
        isFormPublic={isFormPublic}
        formattingRulesCount={formattingRules.length}
        filterRulesCount={filterRules.length}
        hiddenColumnKeys={hiddenColumnKeys}
        widgetsCount={widgets.length}
        isWidgetsCollapsed={isWidgetsCollapsed}
        automations={(table as any).automations || []}
        executingAutomationId={executingAutomationId}
        totalRecordsCount={filteredAndSortedRecords.length}
        onAddRow={handleAddRow}
        onEditSelected={() => {
          if (selectedRecordIds.length === 1) {
            const rec = records.find((r) => r.id === selectedRecordIds[0]);
            if (rec) {
              setSelectedRecordForDetail(rec);
              setIsDetailModalOpen(true);
            }
          }
        }}
        onBulkEdit={() => setIsBulkEditModalOpen(true)}
        onDuplicateSelected={handleDuplicateSelected}
        onDeleteSelected={handleDeleteSelected}
        onRefresh={() => {
          setPageIndex(1);
          setSelectedRecordIds([]);
          setSelectedRecordId(null);
        }}
        onExecuteManualAutomation={handleExecuteManualAutomation}
        onOpenScriptEditor={() => setIsScriptModalOpen(true)}
        onApplyView={applyView}
        onQuickSaveCurrentView={handleQuickSaveCurrentView}
        onOpenSaveViewModal={(defaultName, isDefault) => {
          setSaveViewName(defaultName);
          setSaveViewIsDefault(isDefault);
          setShowSaveViewModal(true);
        }}
        onDeleteView={handleDeleteView}
        onToggleColumnFilters={() => setShowColumnFilters(!showColumnFilters)}
        onSearchChange={(search) => {
          setGlobalSearch(search);
          setPageIndex(1);
        }}
        onExportExcel={handleExportExcel}
        onExportCsv={handleExportCsv}
        onOpenImportModal={() => setShowImportModal(true)}
        onOpenOcrModal={() => setShowOcrModal(true)}
        onOpenEmbedModal={() => setShowIframeModal(true)}
        onOpenFormattingModal={() => setShowFormattingModal(true)}
        onOpenFilterModal={() => setShowFilterModal(true)}
        onToggleColumnVisibility={(colKey) => {
          if (hiddenColumnKeys.includes(colKey)) {
            setHiddenColumnKeys(hiddenColumnKeys.filter((k) => k !== colKey));
          } else {
            setHiddenColumnKeys([...hiddenColumnKeys, colKey]);
          }
        }}
        onToggleAllColumns={(show) => {
          if (show) {
            setHiddenColumnKeys([]);
          } else {
            setHiddenColumnKeys(columns.map((c) => c.key));
          }
        }}
        onOpenAddColumnModal={() => {
          setNewColLabel("");
          setNewColKey("");
          setIsNewColKeyManual(false);
          setShowAddColumnModal(true);
        }}
        onOpenHelpModal={() => setShowHelpModal(true)}
        onToggleWidgetsCollapsed={() => setIsWidgetsCollapsed(!isWidgetsCollapsed)}
        onOpenWidgetModal={() => {
          setEditingWidget(null);
          setIsWidgetModalOpen(true);
        }}
        onOpenApiModal={() => setShowApiModal(true)}
        onChangeViewMode={(mode) => setActiveView(mode)}
        onClearSelection={() => {
          setSelectedRecordIds([]);
          setSelectedRecordId(null);
        }}
      />

      {/* 3. HLAVNÍ OBSAH POHLEDU (TABULKA / KANBAN / KALENDÁŘ) */}
        {columns.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center my-auto min-h-[450px]">
            <div className="w-16 h-16 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600 mb-4 shadow-xs">
              <FileSpreadsheet className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-slate-800 mb-1">
              Tabulka zatím nemá žádné sloupce
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mb-6">
              Nová tabulka je připravena zcela prázdná. Přidejte sloupce podle svých představ.
            </p>
            <button
              type="button"
              onClick={() => {
                setNewColLabel("");
                setNewColKey("");
                setIsNewColKeyManual(false);
                setShowAddColumnModal(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all hover:scale-105 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Přidat první sloupec
            </button>
          </div>
        ) : activeView === "GRID" ? (
          <>
            <div className="flex-1 overflow-auto px-2 sm:px-6 py-2">
              <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-clip inline-block min-w-full">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    {/* 1. Řádek hlavičky: Názvy sloupců s řazením */}
                    <tr className="bg-[#f8fafc] border-b border-slate-300 text-slate-700 font-semibold text-[11px] select-none">
                      <th
                        className="py-2.5 px-3 w-10 text-center select-none cursor-pointer border-r border-slate-200"
                        onClick={handleToggleSelectAll}
                        title="Vybrat všechny záznamy na aktuální stránce"
                      >
                        <input
                          type="checkbox"
                          checked={
                            paginatedRecords.length > 0 &&
                            paginatedRecords.every((r) => selectedRecordIds.includes(r.id))
                          }
                          readOnly
                          className="w-5 h-5 rounded text-[#1e60f0] accent-[#1e60f0] pointer-events-none"
                        />
                      </th>
                      {visibleColumns.map((col) => {
                        const isSorted = sortKey === col.key;
                        const isDragging = draggedColKey === col.key;
                        const isDragOver = dragOverColKey === col.key;
                        const colWidth = columnWidths[col.key];

                        return (
                          <th
                            key={col.id}
                            draggable
                            onDragStart={(e) => handleHeaderDragStart(e, col.key)}
                            onDragOver={(e) => handleHeaderDragOver(e, col.key)}
                            onDrop={(e) => handleHeaderDrop(e, col.key)}
                            onDragEnd={() => {
                              setDraggedColKey(null);
                              setDragOverColKey(null);
                            }}
                            onClick={() => handleSort(col.key)}
                            title="Kliknutím seřadíte, přetažením myší změníte pořadí sloupce"
                            style={{
                              width: colWidth ? `${colWidth}px` : undefined,
                              minWidth: colWidth ? `${colWidth}px` : "140px",
                            }}
                            className={`relative py-2.5 px-3 border-r border-slate-200 cursor-grab active:cursor-grabbing hover:bg-slate-100 transition-all select-none group/th ${
                              isDragging
                                ? "opacity-30 bg-blue-100 border-dashed border-2 border-blue-400"
                                : isDragOver
                                ? "border-l-4 border-l-[#1e60f0] bg-blue-50/70"
                                : ""
                            }`}
                          >
                            <div className="flex items-center justify-between pointer-events-none pr-1">
                              <span className="truncate">{col.label}</span>
                              <div className="flex items-center gap-1 shrink-0 ml-1 text-slate-400">
                                {isSorted ? (
                                  sortDirection === "asc" ? (
                                    <ArrowUp className="w-3.5 h-3.5 text-[#1e60f0]" />
                                  ) : (
                                    <ArrowDown className="w-3.5 h-3.5 text-[#1e60f0]" />
                                  )
                                ) : (
                                  <ArrowUpDown className="w-3 h-3 opacity-40 hover:opacity-100" />
                                )}
                              </div>
                            </div>

                            {/* Resizer úchyt na pravé hraně sloupce */}
                            <div
                              onMouseDown={(e) => handleResizeMouseDown(col.key, e)}
                              onClick={(e) => e.stopPropagation()}
                              className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-[#1e60f0]/60 active:bg-[#1e60f0] z-20"
                              title="Tažením změníte šířku sloupce"
                            />
                          </th>
                        );
                      })}
                      {/* Mobilní sloupec s tlačítkem pro otevření záznamu */}
                      <th className="md:hidden sticky right-0 z-10 w-12 bg-[#f8fafc] border-b border-l border-slate-200" title="Otevřít záznam">
                        <Pencil className="w-3.5 h-3.5 mx-auto text-slate-400" />
                      </th>
                  </tr>

                  {/* 2. Řádek hlavičky: Filtrování per sloupec */}
                  {showColumnFilters && (
                    <tr className="bg-white border-b border-slate-300 text-xs">
                      <td className="py-1 px-2 text-center text-slate-400 border-r border-slate-200">
                        {Object.values(columnFilters).some((v) => v && v !== "ALL") ? (
                          <button
                            type="button"
                            onClick={() => {
                              setColumnFilters({});
                              setPageIndex(1);
                            }}
                            title="Vymazat sloupcové filtry"
                            className="w-4 h-4 rounded text-rose-500 hover:text-white hover:bg-rose-500 flex items-center justify-center font-bold text-[10px] mx-auto cursor-pointer transition-colors"
                          >
                            ✕
                          </button>
                        ) : (
                          <Filter className="w-3 h-3 mx-auto text-slate-400" />
                        )}
                      </td>
                      {visibleColumns.map((col) => {
                        const filterVal = columnFilters[col.key] || "";
                        const isSelect = col.type === "SELECT";
                        const isCheckbox = col.type === "CHECKBOX";
                        const options = Array.isArray(col.config?.options)
                          ? (col.config?.options as { id: string; label: string }[])
                          : [];
                        const colWidth = columnWidths[col.key];

                        return (
                          <td
                            key={`filter-${col.id}`}
                            style={{
                              width: colWidth ? `${colWidth}px` : undefined,
                              minWidth: colWidth ? `${colWidth}px` : "140px",
                            }}
                            className="p-1 border-r border-slate-200"
                          >
                            {isSelect ? (
                              <div className="relative flex items-center">
                                <Search className="w-3 h-3 text-slate-400 absolute left-2 pointer-events-none" />
                                <select
                                  value={filterVal || "ALL"}
                                  onChange={(e) => {
                                    setColumnFilters((prev) => ({
                                      ...prev,
                                      [col.key]: e.target.value === "ALL" ? "" : e.target.value,
                                    }));
                                    setPageIndex(1);
                                  }}
                                  className={`w-full py-1 pl-6 pr-2 text-[11px] bg-slate-50 border rounded focus:outline-none focus:ring-1 focus:ring-[#1e60f0] cursor-pointer ${filterVal
                                    ? "border-blue-500 bg-blue-50/50 text-blue-800 font-bold"
                                    : "border-slate-200 text-slate-600"
                                    }`}
                                >
                                  <option value="ALL">Filtr...</option>
                                  {options.map((opt) => (
                                    <option key={opt.id} value={opt.label}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ) : isCheckbox ? (
                              <select
                                value={filterVal || "ALL"}
                                onChange={(e) => {
                                  setColumnFilters((prev) => ({
                                    ...prev,
                                    [col.key]: e.target.value === "ALL" ? "" : e.target.value,
                                  }));
                                  setPageIndex(1);
                                }}
                                className={`w-full py-1 px-2 text-[11px] bg-slate-50 border rounded focus:outline-none focus:ring-1 focus:ring-[#1e60f0] cursor-pointer ${filterVal
                                  ? "border-blue-500 bg-blue-50/50 text-blue-800 font-bold"
                                  : "border-slate-200 text-slate-600"
                                  }`}
                              >
                                <option value="ALL">Vše</option>
                                <option value="TRUE">✅ Ano</option>
                                <option value="FALSE">❌ Ne</option>
                              </select>
                            ) : (
                              <div className="relative flex items-center">
                                <Search className="w-3 h-3 text-slate-400 absolute left-2 pointer-events-none" />
                                <input
                                  type="text"
                                  value={filterVal}
                                  onChange={(e) => {
                                    setColumnFilters((prev) => ({
                                      ...prev,
                                      [col.key]: e.target.value,
                                    }));
                                    setPageIndex(1);
                                  }}
                                  placeholder="Filtr..."
                                  className={`w-full py-1 pl-6 pr-5 text-[11px] bg-slate-50 border rounded focus:outline-none focus:ring-1 focus:ring-[#1e60f0] ${filterVal
                                    ? "border-blue-500 bg-blue-50/50 text-blue-800 font-bold"
                                    : "border-slate-200 text-slate-700"
                                    }`}
                                />
                                {filterVal && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setColumnFilters((prev) => ({
                                        ...prev,
                                        [col.key]: "",
                                      }));
                                      setPageIndex(1);
                                    }}
                                    className="absolute right-1 text-slate-400 hover:text-slate-600"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            )}
                          </td>
                        );
                      })}
                      <td className="md:hidden sticky right-0 z-10 bg-white border-b border-l border-slate-200" />
                    </tr>
                  )}
                </thead>

                <tbody className="bg-white">
                  {paginatedRecords.length === 0 ? (
                    <tr>
                      <td colSpan={visibleColumns.length + 2} className="py-10 text-center text-slate-400 text-xs border-b border-slate-200">
                        Žádné záznamy neodpovídají zadanému filtru.
                      </td>
                    </tr>
                  ) : (
                    paginatedRecords.map((record, index) => {
                      const isRowSelected = selectedRecordIds.includes(record.id);
                      const rowNumber = (pageIndex - 1) * pageSize + index + 1;
                      const isDirty = !!dirtyChanges[record.id];
                      const { rowStyle, cellStyles } = getFormattingStyles(record);

                      return (
                        <tr
                          key={record.id}
                          onClick={(e) => handleRowClick(record, e)}
                          onDoubleClick={() => handleRowDoubleClick(record)}
                          style={!isRowSelected ? rowStyle : undefined}
                          className={`transition-colors cursor-pointer group ${isRowSelected
                            ? "bg-[#dce9ff] border-l-4 border-l-[#1e60f0] font-medium"
                            : isDirty
                              ? "bg-amber-50/50 hover:bg-amber-100/60 border-l-4 border-l-amber-500"
                              : !rowStyle?.backgroundColor
                                ? "hover:bg-blue-50/20 border-l-4 border-l-transparent"
                                : "hover:brightness-95 border-l-4 border-l-transparent"
                            }`}
                        >
                          <td
                            className="py-2 px-3 text-center select-none cursor-pointer border-r border-b border-slate-200"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleSelectRecord(record.id);
                            }}
                          >
                            <div className="flex items-center justify-center">
                              <input
                                type="checkbox"
                                checked={isRowSelected}
                                readOnly
                                className="w-5 h-5 rounded text-[#1e60f0] accent-[#1e60f0] pointer-events-none"
                              />
                            </div>
                          </td>

                          {visibleColumns.map((col) => {
                            const val = (record.data as Record<string, unknown>)?.[col.key] ?? (record as any)[col.key];
                            return (
                              <TableCell
                                key={col.id}
                                col={col}
                                val={val}
                                record={record}
                                allTables={allTables}
                                columnWidth={columnWidths[col.key]}
                                cellStyle={cellStyles[col.key]}
                                userPermissions={userPermissions}
                                onCellChange={handleCellChange}
                                onOpenDetail={(rec) => {
                                  setSelectedRecordForDetail(rec);
                                  setIsDetailModalOpen(true);
                                }}
                                onOpenLightbox={(img) => setLightboxImage(img)}
                              />
                            );
                          })}

                          {/* Mobilní tlačítko pro otevření detailu záznamu */}
                          <td
                            className={`md:hidden sticky right-0 z-10 py-2 px-2 text-center border-b border-l border-slate-200 ${
                              isRowSelected
                                ? "bg-[#dce9ff]"
                                : isDirty
                                  ? "bg-amber-50"
                                  : "bg-white"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedRecordForDetail(record);
                                setIsDetailModalOpen(true);
                              }}
                              aria-label="Otevřít záznam"
                              title="Otevřít záznam"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#1e60f0] hover:bg-blue-50 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>

              {/* Patičkové agregace (Součty a průměry) */}
              {showTotals && (
                <tfoot>
                  <tr className="bg-[#f8fafc] border-t-2 border-slate-300 text-xs font-bold text-slate-800">
                    <td className="py-2 px-3 text-center text-slate-500 text-[10px] border-r border-b border-slate-200">Σ</td>
                    {visibleColumns.map((col) => {
                      const footer = calculateFooter(col);
                      return (
                        <td key={col.id} className="py-2 px-3 border-r border-b border-slate-200">
                          {footer ? (
                            <div className="text-right font-mono text-[11px]">
                              <div>Součet: {footer.sum}</div>
                              <div className="text-[10px] text-slate-500 font-normal">
                                Průměr: {footer.avg}
                              </div>
                            </div>
                          ) : null}
                          </td>
                        );
                      })}
                      <td className="md:hidden border-b border-slate-200" />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>

          {/* 4. FOOTER */}
          <TableFooter
            pageIndex={pageIndex}
            totalPages={totalPages}
            pageSize={pageSize}
            totalRecords={filteredAndSortedRecords.length}
            activeFilterCount={activeFilterCount}
            showTotals={showTotals}
            onPageChange={(p) => setPageIndex(p)}
            onPageSizeChange={(s) => {
              setPageSize(s);
              setPageIndex(1);
            }}
            onClearFilters={() => {
              setGlobalSearch("");
              setStatusFilter("ALL");
              setColumnFilters({});
              setActiveWidgetFilterId(null);
              setPageIndex(1);
            }}
            onToggleTotals={() => setShowTotals(!showTotals)}
          />
        </>
      ) : activeView === "KANBAN" ? (
        <KanbanView
          records={filteredAndSortedRecords}
          columns={columns}
          table={table}
          badgeShape={badgeShape}
          onRecordClick={(record) => {
            setSelectedRecordForDetail(record);
            setIsDetailModalOpen(true);
          }}
          onStatusChange={(recordId, statusColKey, newStatus) => {
            handleCellChange(recordId, statusColKey, newStatus);
          }}
          onAddNewRecord={async (initialData) => {
            try {
              setLoading(true);
              const res = await fetch(`/api/tables/${table.id}/records`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ data: initialData || {} }),
              });
              const data = await res.json();
              if (res.ok) {
                setRecords([data.record, ...records]);
                setOriginalRecords([data.record, ...originalRecords]);
                setSelectedRecordForDetail(data.record);
                setIsDetailModalOpen(true);
              }
            } catch (e) {
              console.error(e);
            } finally {
              setLoading(false);
            }
          }}
        />
      ) : (
        <CalendarView
          records={filteredAndSortedRecords}
          columns={columns}
          table={table}
          badgeShape={badgeShape}
          onRecordClick={(record) => {
            setSelectedRecordForDetail(record);
            setIsDetailModalOpen(true);
          }}
          onAddNewRecord={async (initialData) => {
            try {
              setLoading(true);
              const res = await fetch(`/api/tables/${table.id}/records`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ data: initialData || {} }),
              });
              const data = await res.json();
              if (res.ok) {
                setRecords([data.record, ...records]);
                setOriginalRecords([data.record, ...originalRecords]);
                setSelectedRecordForDetail(data.record);
                setIsDetailModalOpen(true);
              }
            } catch (e) {
              console.error(e);
            } finally {
              setLoading(false);
            }
          }}
        />
      )
      }

      {/* 5. FLOATING ACTION BUTTON (FAB): Nový řádek vpravo dole (dle požadavku uživatele) */}
      {userPermissions.canCreate && (
        <button
          onClick={handleAddRow}
          disabled={loading}
          title="Přidat nový řádek (+)"
          className="fixed bottom-20 right-4 sm:bottom-7 sm:right-7 z-40 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#1e60f0] hover:bg-blue-700 text-white shadow-2xl flex items-center justify-center transition-all hover:scale-105 active:scale-95 group cursor-pointer"
        >
          <Plus className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.5]" />
        </button>
      )}

      {/* 6. FLOATING HELP BUTTON: Centrum nápovědy v pravém dolním rohu */}
      <button
        type="button"
        onClick={() => setShowHelpModal(true)}
        title="Centrum nápovědy a průvodce (?)"
        className="fixed bottom-2 right-2 z-30 w-7 h-7 rounded-full bg-[#1e60f0] hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center shadow-lg transition-all hover:scale-110 active:scale-95 cursor-pointer ring-2 ring-white"
      >
        ?
      </button>

      {/* 7. MODÁLNÍ OKNO DETAILU A EDITACE ZÁZNAMU */}
      {
        isDetailModalOpen && selectedRecordForDetail && (
          <RecordDetailModal
            isOpen={isDetailModalOpen}
            onClose={() => {
              setIsDetailModalOpen(false);
              setSelectedRecordForDetail(null);
            }}
            record={selectedRecordForDetail}
            table={table}
            columns={columns}
            allTables={allTables}
            linkedChildTables={linkedChildTables}
            workspaceSlug={workspaceSlug}
            appId={appId}
            badgeShape={badgeShape}
            readOnly={!userPermissions.canUpdate}
            onSave={handleSaveRecordFromModal}
            onDuplicate={userPermissions.canCreate ? ((recId) => handleDuplicateRow(recId)) : undefined}
            onDelete={userPermissions.canDelete ? ((recId) => handleDeleteRow(recId)) : undefined}
          />
        )
      }

      {/* 4. PLOVOUCÍ LIŠTA PRO HROMADNÉ ULOŽENÍ NEBO ZAHOZENÍ ZMĚN (DIRTY STATE) */}
      <TableDirtyBar
        dirtyCount={Object.keys(dirtyChanges).length}
        savingBatch={savingBatch}
        onDiscard={handleDiscardChanges}
        onSave={handleSaveBatch}
      />

      {/* 5. MODÁLY */}
      <OcrModal
        isOpen={showOcrModal}
        onClose={() => setShowOcrModal(false)}
        onSaveRecord={handleSaveOcrRecord}
      />

      <AddColumnModal
        isOpen={showAddColumnModal}
        onClose={() => setShowAddColumnModal(false)}
        existingKeys={columns.map((c) => c.key)}
        onCreateColumn={handleCreateColumn}
      />

      <ImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        tableId={table.id}
        onImportSuccess={() => {
          showToast("Import dat proběhl úspěšně!", "success");
          fetch(`/api/tables/${table.id}/records`)
            .then((r) => r.json())
            .then((d) => setRecords(d.records || []));
        }}
      />

      <EmbedFormModal
        isOpen={showIframeModal}
        onClose={() => setShowIframeModal(false)}
        tableId={table.id}
        tableName={table.name}
        columns={columns}
        isFormPublic={isFormPublic}
        shareToken={shareToken}
        onStatusChange={(newStatus, newTok) => {
          setIsFormPublic(newStatus);
          if (newTok) setShareToken(newTok);
        }}
        onToast={showToast}
      />

      {/* Modál pro hromadnou úpravu vybraných záznamů */}
      <BulkEditModal
        isOpen={isBulkEditModalOpen}
        onClose={() => setIsBulkEditModalOpen(false)}
        selectedCount={selectedRecordIds.length}
        columns={columns}
        badgeShape={badgeShape}
        onApply={handleBulkEditApply}
      />

      {/* Modál pro konfiguraci widgetu nad tabulkou */}
      <WidgetConfigModal
        isOpen={isWidgetModalOpen}
        onClose={() => {
          setIsWidgetModalOpen(false);
          setEditingWidget(null);
        }}
        onSave={handleSaveWidget}
        onDelete={handleDeleteWidget}
        widgetToEdit={editingWidget}
        columns={columns}
      />

      {/* Modál pro JavaScript skriptování tabulky */}
      <ScriptEditorModal
        isOpen={isScriptModalOpen}
        onClose={() => setIsScriptModalOpen(false)}
        tableId={table.id}
        tableName={table.name}
        columns={columns}
        initialScript={(table as any).customScript || ""}
        onSave={async (scriptCode) => {
          await fetch(`/api/tables/${table.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ customScript: scriptCode }),
          });
          (table as any).customScript = scriptCode;
        }}
      />

      <SaveViewModal
        isOpen={showSaveViewModal}
        onClose={() => setShowSaveViewModal(false)}
        onSave={handleSaveAsNewView}
        saving={savingView}
      />

      {/* Modál: Podmíněné formátování */}
      <ConditionalFormattingModal
        isOpen={showFormattingModal}
        onClose={() => setShowFormattingModal(false)}
        columns={columns}
        rules={formattingRules}
        onSave={handleSaveFormattingRules}
      />

      {/* Modál: Pokročilé filtry tabulky */}
      <FilterModal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        columns={columns}
        rules={filterRules}
        onApply={(newRules) => {
          setFilterRules(newRules);
          setPageIndex(1);
          showToast(
            newRules.length > 0
              ? `Aplikováno ${newRules.length} pravidel filtru`
              : "Všechny filtry byly vymazány",
            "info"
          );
        }}
      />

      <ImageLightboxModal
        imageUrl={lightboxImage}
        onClose={() => setLightboxImage(null)}
      />

      <ShortcutsModal
        isOpen={showShortcutsModal}
        onClose={() => setShowShortcutsModal(false)}
      />

      <ApiDocsModal
        isOpen={showApiModal}
        onClose={() => setShowApiModal(false)}
        table={table}
        columns={columns}
        workspaceSlug={workspaceSlug}
        onToast={showToast}
      />

      {/* CENTRUM NÁPOVĚDY A PRŮVODCE SYSTÉMEM */}
      <HelpCenterModal
        isOpen={showHelpModal}
        onClose={() => setShowHelpModal(false)}
        workspaceSlug={workspaceSlug}
      />

      {/* Plovoucí Toast notifikace */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border text-xs font-bold animate-in slide-in-from-bottom-3 duration-200 ${
            toast.type === "success"
              ? "bg-emerald-600 text-white border-emerald-700 shadow-emerald-900/20"
              : toast.type === "error"
              ? "bg-red-600 text-white border-red-700 shadow-red-900/20"
              : "bg-slate-900 text-white border-slate-800 shadow-slate-950/20"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-200 shrink-0" />
          ) : toast.type === "error" ? (
            <X className="w-4 h-4 text-red-200 shrink-0" />
          ) : (
            <Sparkles className="w-4 h-4 text-blue-300 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
