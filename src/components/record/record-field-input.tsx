"use client";

import React from "react";
import {
  X,
  Type,
  AlignLeft,
  Hash,
  DollarSign,
  Calendar,
  CheckSquare,
  Paperclip,
  Image as ImageIcon,
  Globe,
  Tag,
  Link2,
  FileText,
  ExternalLink,
  Upload,
  Loader2,
  Trash2,
  Maximize2,
  ChevronDown,
} from "lucide-react";
import SelectBadge, { SelectOption } from "../select-badge";
import DateCell from "../date-cell";

export interface Column {
  id: string;
  key: string;
  label: string;
  type: string;
  isRequired?: boolean;
  isPrimary?: boolean;
  config?: Record<string, unknown>;
}

interface RecordFieldInputProps {
  col: Column;
  value: unknown;
  readOnly?: boolean;
  badgeShape?: "circle" | "square";
  relationLabels?: Record<string, string>;
  isUploading?: boolean;
  onChange: (val: unknown) => void;
  onUpload?: (file: File) => void;
  onOpenRelationPicker?: (info: {
    colKey: string;
    targetTableId: string;
    displayColumnKey?: string;
    allowCreateNew?: boolean;
    selectedId?: string | null;
  }) => void;
}

export function getColIcon(type: string) {
  switch (type) {
    case "TEXT":
      return <Type className="w-3.5 h-3.5 text-blue-500" />;
    case "LONG_TEXT":
      return <AlignLeft className="w-3.5 h-3.5 text-indigo-500" />;
    case "NUMBER":
      return <Hash className="w-3.5 h-3.5 text-emerald-500" />;
    case "CURRENCY":
      return <DollarSign className="w-3.5 h-3.5 text-amber-500" />;
    case "DATE":
      return <Calendar className="w-3.5 h-3.5 text-purple-500" />;
    case "CHECKBOX":
      return <CheckSquare className="w-3.5 h-3.5 text-teal-500" />;
    case "FILE":
      return <Paperclip className="w-3.5 h-3.5 text-blue-500" />;
    case "IMAGE":
      return <ImageIcon className="w-3.5 h-3.5 text-pink-500" />;
    case "URL":
      return <Globe className="w-3.5 h-3.5 text-cyan-500" />;
    case "SELECT":
      return <Tag className="w-3.5 h-3.5 text-rose-500" />;
    case "RELATION":
      return <Link2 className="w-3.5 h-3.5 text-blue-600" />;
    default:
      return <Type className="w-3.5 h-3.5 text-slate-400" />;
  }
}

export default function RecordFieldInput({
  col,
  value: val,
  readOnly = false,
  badgeShape = "circle",
  relationLabels = {},
  isUploading = false,
  onChange,
  onUpload,
  onOpenRelationPicker,
}: RecordFieldInputProps) {
  const options = Array.isArray(col.config?.options)
    ? (col.config?.options as SelectOption[])
    : [];

  if (col.type === "SELECT") {
    return (
      <div className="pt-0.5">
        <SelectBadge
          value={String(val || "")}
          options={options}
          badgeDisplayType={(col.config as any)?.badgeDisplayType}
          badgeShape={(col.config as any)?.badgeShape || badgeShape}
          badgeStyle={(col.config as any)?.badgeStyle || "subtle"}
          onChange={onChange}
          className="w-full justify-between py-2 px-3 text-xs"
        />
      </div>
    );
  }

  if (col.type === "RELATION") {
    const targetTableId = (col.config as any)?.targetTableId;
    return (
      <div className="relative">
        <div
          onClick={() => {
            if (readOnly || !onOpenRelationPicker || !targetTableId) return;
            onOpenRelationPicker({
              colKey: col.key,
              targetTableId,
              displayColumnKey: (col.config as any)?.displayColumnKey,
              allowCreateNew: (col.config as any)?.allowCreateNew !== false,
              selectedId: typeof val === "string" ? val : null,
            });
          }}
          className={`w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-2 transition-all cursor-pointer hover:bg-slate-100/80 hover:border-slate-300 ${
            val ? "text-slate-900 font-medium" : "text-slate-400"
          }`}
        >
          <span className="truncate">
            {val
              ? relationLabels[String(val)] || `Záznam #${String(val).slice(0, 8)}`
              : "Vyberte ze seznamu..."}
          </span>

          <div className="flex items-center gap-1 shrink-0 text-slate-400">
            <button
              type="button"
              title="Otevřít číselník / výběr"
              className="p-1 hover:text-[#1e60f0] hover:bg-blue-50 rounded transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            {Boolean(val) && !readOnly && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange("");
                }}
                title="Zrušit výběr"
                className="p-1 hover:text-red-500 hover:bg-red-50 rounded transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <ChevronDown className="w-3.5 h-3.5 ml-0.5 text-slate-400" />
          </div>
        </div>
      </div>
    );
  }

  if (col.type === "CHECKBOX") {
    return (
      <div className="flex items-center gap-3 pt-1">
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={!!val}
            onChange={(e) => onChange(e.target.checked)}
            className="sr-only peer"
            disabled={readOnly}
          />
          <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#1e60f0]"></div>
        </label>
        <span className="text-xs font-medium text-slate-600">
          {val ? "Ano" : "Ne"}
        </span>
      </div>
    );
  }

  if (col.type === "LONG_TEXT") {
    return (
      <textarea
        rows={3}
        value={val !== undefined && val !== null ? String(val) : ""}
        onChange={(e) => onChange(e.target.value)}
        disabled={readOnly}
        placeholder={`Zadejte ${col.label.toLowerCase()}...`}
        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1e60f0]/30 focus:border-[#1e60f0] transition-colors"
      />
    );
  }

  if (col.type === "DATE") {
    return (
      <DateCell
        variant="form"
        value={val}
        disabled={readOnly}
        onChange={onChange}
      />
    );
  }

  if (col.type === "CURRENCY" || col.type === "NUMBER") {
    return (
      <div className="relative">
        <input
          type="number"
          step="any"
          value={val !== undefined && val !== null ? String(val) : ""}
          onChange={(e) => onChange(e.target.value ? Number(e.target.value) : "")}
          disabled={readOnly}
          placeholder="0.00"
          className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1e60f0]/30 focus:border-[#1e60f0] font-mono transition-colors"
        />
        {col.type === "CURRENCY" && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
            Kč
          </span>
        )}
      </div>
    );
  }

  if (col.type === "FILE") {
    return (
      <div className="space-y-2">
        {val ? (
          <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="flex items-center gap-2.5 min-w-0 pr-2">
              <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-800 truncate" title={String(val)}>
                  {(() => {
                    const str = String(val);
                    if (str.startsWith("data:")) return "Nahraný soubor (Base64)";
                    try {
                      const u = new URL(str, "http://localhost");
                      const p = u.pathname.substring(u.pathname.lastIndexOf("/") + 1);
                      return p || str;
                    } catch {
                      return str;
                    }
                  })()}
                </div>
                <div className="text-[10px] text-slate-400 truncate max-w-xs">
                  {String(val).startsWith("data:") ? "Příloha uložena" : String(val)}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <a
                href={String(val)}
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold border border-slate-200 flex items-center gap-1 transition-colors"
                title="Otevřít soubor v nové záložce"
              >
                <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
                <span>Otevřít</span>
              </a>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => onChange("")}
                  className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                  title="Smazat soubor"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ) : null}

        {!readOnly && (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={val !== undefined && val !== null && !String(val).startsWith("data:") ? String(val) : ""}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Vložte URL souboru (https://...)"
              className="flex-1 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1e60f0]/30 focus:border-[#1e60f0]"
            />
            {onUpload && (
              <label
                className={`px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer border border-slate-200 flex items-center gap-1 shrink-0 transition-colors ${
                  isUploading ? "opacity-50 pointer-events-none" : ""
                }`}
              >
                {isUploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1e60f0]" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>{isUploading ? "Nahrávám..." : val ? "Změnit" : "Nahrát"}</span>
                <input
                  type="file"
                  accept="*/*"
                  disabled={isUploading}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUpload(f);
                  }}
                />
              </label>
            )}
          </div>
        )}
      </div>
    );
  }

  if (col.type === "IMAGE") {
    return (
      <div className="space-y-2">
        {val ? (
          <div className="relative inline-block border border-slate-200 rounded-xl overflow-hidden bg-slate-50 group">
            <img
              src={String(val)}
              alt={col.label}
              className="max-h-48 max-w-full object-contain rounded-lg"
            />
            <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
              <a
                href={String(val)}
                target="_blank"
                rel="noreferrer"
                className="p-1 bg-black/60 hover:bg-black/80 text-white rounded-md shadow-xs transition-colors"
                title="Otevřít obrázek"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => onChange("")}
                  className="p-1 bg-red-600/80 hover:bg-red-600 text-white rounded-md shadow-xs transition-colors cursor-pointer"
                  title="Odstranit obrázek"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ) : null}

        {!readOnly && (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={val !== undefined && val !== null && !String(val).startsWith("data:") ? String(val) : ""}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Vložte URL obrázku (https://...)"
              className="flex-1 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1e60f0]/30 focus:border-[#1e60f0]"
            />
            {onUpload && (
              <label
                className={`px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer border border-slate-200 flex items-center gap-1 shrink-0 transition-colors ${
                  isUploading ? "opacity-50 pointer-events-none" : ""
                }`}
              >
                {isUploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1e60f0]" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>{isUploading ? "Nahrávám..." : val ? "Změnit" : "Nahrát"}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploading}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUpload(f);
                  }}
                />
              </label>
            )}
          </div>
        )}
      </div>
    );
  }

  if (col.type === "URL") {
    return (
      <div className="relative flex items-center">
        <Globe className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="url"
          value={val !== undefined && val !== null ? String(val) : ""}
          onChange={(e) => onChange(e.target.value)}
          disabled={readOnly}
          placeholder="https://example.com"
          className="w-full pl-8 pr-8 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1e60f0]/30 focus:border-[#1e60f0] transition-colors"
        />
        {Boolean(val && typeof val === "string") && (
          <a
            href={String(val)}
            target="_blank"
            rel="noreferrer"
            className="absolute right-2.5 text-blue-600 hover:text-blue-800"
            title="Otevřít odkaz"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    );
  }

  // Default TEXT input
  return (
    <input
      type="text"
      value={val !== undefined && val !== null ? String(val) : ""}
      onChange={(e) => onChange(e.target.value)}
      disabled={readOnly}
      placeholder={`Zadejte ${col.label.toLowerCase()}...`}
      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1e60f0]/30 focus:border-[#1e60f0] transition-colors"
    />
  );
}
