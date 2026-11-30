"use client";

import React from "react";
import { Flame, Leaf, Globe, Paperclip, Link2 } from "lucide-react";
import SelectBadge, { SelectOption } from "@/components/select-badge";
import DateCell from "@/components/date-cell";

interface Column {
  id: string;
  name?: string;
  key: string;
  type: string;
  label?: string;
  config?: any;
}

interface TableCellProps {
  col: Column;
  val: unknown;
  record: { id: string; data: Record<string, unknown> };
  allTables: any[];
  columnWidth?: number;
  cellStyle?: React.CSSProperties;
  userPermissions: {
    canUpdate: boolean;
  };
  onCellChange: (recordId: string, colKey: string, value: unknown) => void;
  onOpenDetail: (record: any) => void;
  onOpenLightbox: (imageUrl: string) => void;
}

export function formatRelationDisplay(col: Column, val: unknown, allTables: any[]): string | null {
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
}

export const TableCell = React.memo(function TableCell({
  col,
  val,
  record,
  allTables,
  columnWidth,
  cellStyle,
  userPermissions,
  onCellChange,
  onOpenDetail,
  onOpenLightbox,
}: TableCellProps) {
  const isStatusCol = col.key.toLowerCase().includes("stav") || col.key.toLowerCase().includes("status");
  const isPriorityCol = col.key.toLowerCase().includes("priorit");
  const rawOpts = (col.config as any)?.options;
  const selectOptions: SelectOption[] = Array.isArray(rawOpts)
    ? rawOpts.map((o: any, idx: number) => {
        if (typeof o === "string") {
          return { id: o, label: o, color: undefined };
        }
        return {
          id: o?.id || o?.label || `opt_${idx}`,
          label: o?.label || String(o),
          color: o?.color,
        };
      })
    : [];
  const colConfig = (col.config as any) || {};
  const badgeShape = colConfig.badgeShape || "circle";
  const badgeStyle = colConfig.badgeStyle || "subtle";
  const badgeDisplayType = colConfig.badgeDisplayType;

  return (
    <td
      style={{
        width: columnWidth ? `${columnWidth}px` : undefined,
        maxWidth: columnWidth ? `${columnWidth}px` : undefined,
        ...(cellStyle || {}),
      }}
      className="py-1.5 px-2.5 border-r border-b border-slate-200 text-xs overflow-hidden"
      onClick={(e) => {
        const input = e.currentTarget.querySelector("input, select, textarea") as HTMLElement | null;
        if (input && e.target !== input) {
          input.focus();
        }
      }}
    >
      {col.type === "CHECKBOX" ? (
        <div
          className="flex items-center justify-center py-1 cursor-pointer w-full h-full"
          onClick={(e) => {
            e.stopPropagation();
            onCellChange(record.id, col.key, !val);
          }}
        >
          <input
            type="checkbox"
            checked={!!val}
            readOnly
            className="w-5 h-5 rounded text-[#1e60f0] accent-[#1e60f0] pointer-events-none"
          />
        </div>
      ) : isPriorityCol ? (
        /* Styl priorit: TOP s plamínkem, MED s lístkem */
        <div className="flex items-center gap-1.5">
          {String(val).toUpperCase().includes("TOP") || String(val).toUpperCase().includes("HIGH") ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600">
              <Flame className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
              <span>TOP</span>
            </span>
          ) : String(val).toUpperCase().includes("MED") || String(val).toUpperCase().includes("STŘEDNÍ") ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
              <Leaf className="w-3.5 h-3.5 text-emerald-500 fill-emerald-500" />
              <span>MED</span>
            </span>
          ) : (
            <span className="text-slate-500 text-xs">{String(val || "")}</span>
          )}
        </div>
      ) : col.type === "SELECT" || isStatusCol || selectOptions.length > 0 ? (
        /* Barevný štítek s odrážkou (kruh/čtverec) nebo pozadím dle konfigurace */
        <SelectBadge
          value={val !== undefined && val !== null ? String(val) : ""}
          options={selectOptions}
          badgeShape={badgeShape}
          badgeStyle={badgeStyle}
          badgeDisplayType={badgeDisplayType}
          onChange={(newVal) => onCellChange(record.id, col.key, newVal)}
        />
      ) : col.type === "RELATION" ? (
        val ? (
          <div className="flex items-center">
            <span
              onClick={(e) => {
                e.stopPropagation();
                onOpenDetail(record);
              }}
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-blue-50/80 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-medium transition-colors max-w-[200px] truncate cursor-pointer shadow-2xs"
              title="Kliknutím otevřete detail záznamu"
            >
              <Link2 className="w-3 h-3 shrink-0 text-blue-500" />
              <span className="truncate">{formatRelationDisplay(col, val, allTables)}</span>
            </span>
          </div>
        ) : (
          <span
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetail(record);
            }}
            className="text-[10px] text-slate-300 italic hover:text-blue-500 cursor-pointer"
          >
            — vybrat —
          </span>
        )
      ) : col.type === "FILE" ? (
        val ? (
          <div className="flex items-center">
            <a
              href={String(val)}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-medium transition-colors max-w-[180px] truncate"
              title={String(val)}
            >
              <Paperclip className="w-3 h-3 shrink-0" />
              <span className="truncate">
                {(() => {
                  const s = String(val);
                  if (s.startsWith("data:")) return "Soubor";
                  try {
                    const u = new URL(s, "http://localhost");
                    const p = u.pathname.substring(u.pathname.lastIndexOf("/") + 1);
                    return p || s;
                  } catch {
                    return s;
                  }
                })()}
              </span>
            </a>
          </div>
        ) : (
          <span className="text-[10px] text-slate-300 italic">—</span>
        )
      ) : col.type === "IMAGE" ? (
        val ? (
          <div className="flex items-center">
            <img
              src={String(val)}
              alt={col.label || col.name}
              onClick={(e) => {
                e.stopPropagation();
                onOpenLightbox(String(val));
              }}
              className="w-7 h-7 rounded-md object-cover border border-slate-200 shadow-2xs hover:scale-125 transition-transform cursor-pointer"
              title="Kliknutím zobrazíte celý obrázek"
            />
          </div>
        ) : (
          <span className="text-[10px] text-slate-300 italic">—</span>
        )
      ) : col.type === "URL" || (typeof val === "string" && (val.startsWith("http://") || val.startsWith("https://"))) ? (
        <a
          href={String(val)}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="text-[#1e60f0] hover:underline flex items-center gap-1 truncate max-w-full"
          title={String(val)}
        >
          <Globe className="w-3 h-3 shrink-0" />
          <span className="truncate">{String(val)}</span>
        </a>
      ) : col.type === "LONG_TEXT" ? (
        <div
          className="truncate max-w-[220px] text-slate-700 select-text"
          title={String(val || "")}
        >
          {String(val || "")}
        </div>
      ) : col.type === "DATE" ? (
        <DateCell
          value={val}
          disabled={!userPermissions.canUpdate}
          onChange={(newVal) => onCellChange(record.id, col.key, newVal)}
        />
      ) : (
        <input
          type={
            col.type === "NUMBER" || col.type === "CURRENCY" ? "number" : "text"
          }
          value={val !== undefined && val !== null ? String(val) : ""}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) =>
            onCellChange(
              record.id,
              col.key,
              col.type === "NUMBER" || col.type === "CURRENCY"
                ? Number(e.target.value)
                : e.target.value
            )
          }
          className={`w-full text-xs py-1 px-2 rounded border border-transparent hover:border-slate-300 focus:border-[#1e60f0] bg-transparent ${
            col.type === "CURRENCY" || col.type === "NUMBER"
              ? "text-right font-mono"
              : ""
          }`}
        />
      )}
    </td>
  );
});
