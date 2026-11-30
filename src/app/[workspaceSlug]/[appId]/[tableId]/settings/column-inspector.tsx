"use client";

import React from "react";
import Link from "next/link";
import {
  SlidersHorizontal,
  Plus,
  Sparkles,
  Link2,
  Loader2,
  Type,
  AlignLeft,
  Hash,
  Coins,
  Calendar,
  ListFilter,
  CheckSquare,
  Paperclip,
  Image as ImageIcon,
  Globe,
  X,
} from "lucide-react";
import { slugifyColumnKey, generateUniqueColumnKey } from "@/lib/utils";

export interface OptionItem {
  id: string;
  label: string;
  color: string;
}

export interface ColumnItem {
  id: string;
  key: string;
  label: string;
  type: string;
  isPrimary: boolean;
}

export interface AvailableTable {
  id: string;
  name: string;
  singularName: string;
  columns: {
    id: string;
    key: string;
    label: string;
    isPrimary: boolean;
    type: string;
  }[];
}

export interface ColumnInspectorProps {
  editingColId: string | null;
  label: string;
  onLabelChange: (val: string) => void;
  colKey: string;
  setColKey: (val: string) => void;
  isKeyManual: boolean;
  setIsKeyManual: (val: boolean) => void;
  type: string;
  setType: (val: string) => void;
  description: string;
  setDescription: (val: string) => void;
  defaultValue: string;
  setDefaultValue: (val: string) => void;
  currency: string;
  setCurrency: (val: string) => void;
  precision: number;
  setPrecision: (val: number) => void;
  options: OptionItem[];
  setOptions: (opts: OptionItem[]) => void;
  badgeDisplayType: "circle" | "square" | "badge";
  setBadgeDisplayType: (val: "circle" | "square" | "badge") => void;
  badgeFillStyle: "subtle" | "fill";
  setBadgeFillStyle: (val: "subtle" | "fill") => void;
  targetTableId: string;
  setTargetTableId: (val: string) => void;
  displayColumnKey: string;
  setDisplayColumnKey: (val: string) => void;
  allowCreateNew: boolean;
  setAllowCreateNew: (val: boolean) => void;
  relationMultiple: boolean;
  setRelationMultiple: (val: boolean) => void;
  isRequired: boolean;
  setIsRequired: (val: boolean) => void;
  isUnique: boolean;
  setIsUnique: (val: boolean) => void;
  isPrimary: boolean;
  setIsPrimary: (val: boolean) => void;
  saving: boolean;
  availableTables: AvailableTable[];
  columns: ColumnItem[];
  currentTableId: string;
  workspaceSlug: string;
  appId: string;
  onSaveColumn: (e: React.FormEvent) => void;
  onStartNewColumn: () => void;
  onAddOption: () => void;
  onRemoveOption: (id: string, index: number) => void;
}

export function ColumnInspector({
  editingColId,
  label,
  onLabelChange,
  colKey,
  setColKey,
  isKeyManual,
  setIsKeyManual,
  type,
  setType,
  description,
  setDescription,
  defaultValue,
  setDefaultValue,
  currency,
  setCurrency,
  precision,
  setPrecision,
  options,
  setOptions,
  badgeDisplayType,
  setBadgeDisplayType,
  badgeFillStyle,
  setBadgeFillStyle,
  targetTableId,
  setTargetTableId,
  displayColumnKey,
  setDisplayColumnKey,
  allowCreateNew,
  setAllowCreateNew,
  relationMultiple,
  setRelationMultiple,
  isRequired,
  setIsRequired,
  isUnique,
  setIsUnique,
  isPrimary,
  setIsPrimary,
  saving,
  availableTables,
  columns,
  currentTableId,
  workspaceSlug,
  appId,
  onSaveColumn,
  onStartNewColumn,
  onAddOption,
  onRemoveOption,
}: ColumnInspectorProps) {
  return (
    <div className="lg:col-span-7 flex flex-col h-full bg-slate-50 overflow-y-auto p-6 space-y-6">
      <form onSubmit={onSaveColumn} className="space-y-6 max-w-2xl">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-blue-600" />
              {editingColId ? `Úprava sloupce: ${label}` : "Přidat nový sloupec do tabulky"}
            </h2>
            {editingColId && (
              <button
                type="button"
                onClick={onStartNewColumn}
                className="text-xs text-blue-600 hover:underline font-semibold"
              >
                + Přejít na přidání nového
              </button>
            )}
          </div>

          {/* 1. Základní nastavení */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Název sloupce (Label) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={label}
                onChange={(e) => onLabelChange(e.target.value)}
                placeholder="např. Telefonní číslo, IČO..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Systémový identifikátor (Key)
                </label>
                {!editingColId && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsKeyManual(false);
                      const existingKeys = new Set(columns.map((c) => c.key));
                      setColKey(generateUniqueColumnKey(slugifyColumnKey(label), existingKeys));
                    }}
                    className="text-[10px] text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
                    title="Vygenerovat klíč automaticky z názvu"
                  >
                    <Sparkles className="w-2.5 h-2.5" /> Generovat z názvu
                  </button>
                )}
              </div>
              <input
                type="text"
                disabled={!!editingColId}
                value={colKey}
                onChange={(e) => {
                  const v = e.target.value;
                  setColKey(v);
                  setIsKeyManual(!!v.trim());
                }}
                placeholder="fld_telefon"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono bg-slate-50 disabled:text-slate-400"
              />
              <p className="text-[10px] text-slate-400 mt-0.5">
                Unikátní identifikátor pole v databázi a API (např. <code>fld_telefon</code>)
              </p>
            </div>
          </div>

          {/* 2. Datový typ */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Datový typ pole <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { val: "TEXT", lbl: "Krátký text", icon: Type },
                { val: "LONG_TEXT", lbl: "Dlouhý text (poznámka)", icon: AlignLeft },
                { val: "NUMBER", lbl: "Číslo", icon: Hash },
                { val: "CURRENCY", lbl: "Měna", icon: Coins },
                { val: "DATE", lbl: "Datum", icon: Calendar },
                { val: "SELECT", lbl: "Výběr (Dropdown)", icon: ListFilter },
                { val: "RELATION", lbl: "Vazba / Číselník", icon: Link2 },
                { val: "CHECKBOX", lbl: "Přepínač (Ano/Ne)", icon: CheckSquare },
                { val: "FILE", lbl: "Soubor / Dokument (PDF, atd.)", icon: Paperclip },
                { val: "IMAGE", lbl: "Obrázek (Miniatura)", icon: ImageIcon },
                { val: "URL", lbl: "Webový odkaz (URL)", icon: Globe },
              ].map((item) => {
                const IconComponent = item.icon;
                const isSelected = type === item.val;

                return (
                  <button
                    type="button"
                    key={item.val}
                    disabled={!!editingColId}
                    onClick={() => setType(item.val)}
                    className={`p-2.5 rounded-xl border text-left text-xs flex items-center gap-2 transition-all ${
                      isSelected
                        ? "bg-blue-50 border-blue-500 text-blue-700 font-bold ring-2 ring-blue-500/20"
                        : "border-slate-200 hover:border-slate-300 text-slate-700 bg-white"
                    } disabled:opacity-80`}
                  >
                    <IconComponent className="w-4 h-4 shrink-0 text-slate-500" />
                    <span className="truncate">{item.lbl}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Popis a nápověda */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Popis a nápověda pro uživatele
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="např. Zadejte telefonní číslo ve formátu +420..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          {/* 4. Výchozí hodnota */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Výchozí hodnota (Default value)
            </label>
            <input
              type="text"
              value={defaultValue}
              onChange={(e) => setDefaultValue(e.target.value)}
              placeholder="Automaticky předvyplněná hodnota při vytvoření řádku"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          {/* 5. Specifická konfigurace dle typu (Měna / Select / Relation) */}
          {type === "RELATION" && (
            <div className="p-4 bg-blue-50/60 rounded-xl border border-blue-200/90 space-y-3.5 animate-in fade-in">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-blue-600 text-white flex items-center justify-center shadow-xs">
                  <Link2 className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800">
                    Nastavení relační vazby (Číselník / Výběr z jiné tabulky)
                  </span>
                  <p className="text-[11px] text-slate-500">
                    Propojí záznam s jinou tabulkou (např. výběr Firmy, Odběratele, Parcely nebo Položky faktury).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Cílová tabulka pro výběr <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={targetTableId}
                    onChange={(e) => {
                      const newTblId = e.target.value;
                      setTargetTableId(newTblId);
                      const chosenTbl = availableTables.find((t) => t.id === newTblId);
                      const prim = chosenTbl?.columns.find((c) => c.isPrimary) || chosenTbl?.columns[0];
                      setDisplayColumnKey(prim?.key || "");
                    }}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 font-medium"
                  >
                    <option value="">-- Vyberte tabulku --</option>
                    {availableTables.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} {t.id === currentTableId ? "(Tato tabulka - rekurze)" : ""}
                      </option>
                    ))}
                  </select>
                  {availableTables.length === 0 && (
                    <p className="text-[10px] text-amber-600 mt-1">V této aplikaci zatím nejsou jiné tabulky.</p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Zobrazovaný sloupec
                  </label>
                  <select
                    value={displayColumnKey}
                    onChange={(e) => setDisplayColumnKey(e.target.value)}
                    disabled={!targetTableId}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    <option value="">-- Výchozí (Primární sloupec) --</option>
                    {availableTables
                      .find((t) => t.id === targetTableId)
                      ?.columns.map((c) => (
                        <option key={c.id} value={c.key}>
                          {c.label} ({c.type}) {c.isPrimary ? "[Primární]" : ""}
                        </option>
                      ))}
                  </select>
                  <p className="text-[10px] text-slate-400 mt-0.5">Hodnota tohoto sloupce se zobrazí v buňce / číselníku.</p>
                </div>
              </div>

              <div className="pt-2 border-t border-blue-200/60 space-y-2">
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowCreateNew}
                    onChange={(e) => setAllowCreateNew(e.target.checked)}
                    className="rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span className="font-medium">Povolit tlačítko „+“ pro rychlé vytvoření nového záznamu přímo z výběru</span>
                </label>

                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={relationMultiple}
                    onChange={(e) => setRelationMultiple(e.target.checked)}
                    className="rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span className="font-medium">Povolit vícenásobný výběr (Vazba N:M)</span>
                </label>
              </div>
            </div>
          )}

          {type === "CURRENCY" && (
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <span className="text-xs font-bold text-slate-700">Formát měny</span>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Měna</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-white"
                  >
                    <option value="CZK">CZK (Kč)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Počet desetinných míst
                  </label>
                  <select
                    value={precision}
                    onChange={(e) => setPrecision(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-white"
                  >
                    <option value={0}>0 (Celá čísla)</option>
                    <option value={2}>2 desetinná místa</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {type === "SELECT" && (
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-4">
              {/* Styl zobrazení štítků */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-700 block">Styl zobrazení v tabulce</span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setBadgeDisplayType("circle")}
                    className={`p-2.5 rounded-lg border text-left transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                      badgeDisplayType === "circle"
                        ? "border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20 shadow-xs"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium text-slate-800">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0 shadow-2xs" />
                      <span>Ukázka</span>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-700">Odrážka kruh</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBadgeDisplayType("square")}
                    className={`p-2.5 rounded-lg border text-left transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                      badgeDisplayType === "square"
                        ? "border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20 shadow-xs"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium text-slate-800">
                      <span className="w-2.5 h-2.5 rounded-[3px] bg-emerald-500 shrink-0 shadow-2xs" />
                      <span>Ukázka</span>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-700">Odrážka čtverec</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBadgeDisplayType("badge")}
                    className={`p-2.5 rounded-lg border text-left transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                      badgeDisplayType === "badge"
                        ? "border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20 shadow-xs"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                        badgeFillStyle === "fill"
                          ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
                          : "bg-blue-500/15 text-blue-600 border-blue-500/30"
                      }`}
                    >
                      {badgeFillStyle !== "fill" && <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />}
                      <span>Ukázka</span>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-700">Pozadí štítku</span>
                  </button>
                </div>

                {badgeDisplayType === "badge" && (
                  <div className="flex items-center gap-2 pt-1 pl-0.5">
                    <span className="text-[11px] text-slate-500 font-medium">Varianta štítku:</span>
                    <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-white text-xs">
                      <button
                        type="button"
                        onClick={() => setBadgeFillStyle("subtle")}
                        className={`px-2 py-0.5 rounded-md font-medium text-[11px] transition-colors cursor-pointer ${
                          badgeFillStyle === "subtle"
                            ? "bg-blue-50 text-blue-700 font-semibold"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        Jemné podbarvení
                      </button>
                      <button
                        type="button"
                        onClick={() => setBadgeFillStyle("fill")}
                        className={`px-2 py-0.5 rounded-md font-medium text-[11px] transition-colors cursor-pointer ${
                          badgeFillStyle === "fill"
                            ? "bg-blue-600 text-white font-semibold"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        Plná výplň
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <hr className="border-slate-200/80 my-2" />

              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Možnosti výběru a barvy štítků</span>
                <button
                  type="button"
                  onClick={onAddOption}
                  className="px-2 py-1 bg-white border border-slate-300 rounded text-[11px] font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Přidat možnost
                </button>
              </div>

              <div className="space-y-2">
                {options.map((opt, idx) => (
                  <div key={opt.id ? `opt-${opt.id}` : `opt-idx-${idx}`} className="flex items-center gap-2">
                    <input
                      type="color"
                      value={opt.color}
                      onChange={(e) => {
                        const newOpts = [...options];
                        newOpts[idx].color = e.target.value;
                        setOptions(newOpts);
                      }}
                      className="w-7 h-7 rounded border border-slate-300 p-0.5 cursor-pointer bg-white"
                    />
                    <input
                      type="text"
                      value={opt.label}
                      onChange={(e) => {
                        const newOpts = [...options];
                        newOpts[idx].label = e.target.value;
                        setOptions(newOpts);
                      }}
                      className="flex-1 px-2.5 py-1.5 text-xs border rounded-lg bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => onRemoveOption(opt.id, idx)}
                      className="p-1.5 text-slate-400 hover:text-red-500 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. Pravidla a validace */}
          <div className="pt-2 border-t border-slate-100 space-y-3">
            <span className="text-xs font-bold text-slate-700">Pravidla a chování pole</span>

            <div className="space-y-2">
              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRequired}
                  onChange={(e) => setIsRequired(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600"
                />
                <span>
                  <strong>Povinné pole:</strong> uživatel nemůže uložit záznam bez vyplnění této hodnoty
                </span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isUnique}
                  onChange={(e) => setIsUnique(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600"
                />
                <span>
                  <strong>Unikátní hodnota:</strong> hodnota se nesmí v tabulce opakovat (např. IČO, kód položky)
                </span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPrimary}
                  onChange={(e) => setIsPrimary(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600"
                />
                <span>
                  <strong>Primární pole:</strong> slouží jako hlavní název záznamu při vazbách na jiné tabulky
                </span>
              </label>
            </div>
          </div>

          {/* Tlačítka uložení */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <Link
              href={`/${workspaceSlug}/${appId}/${currentTableId}`}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Zrušit a zpět do tabulky
            </Link>

            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-md transition-colors disabled:opacity-50 flex items-center gap-1.5"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {editingColId ? "Uložit změny sloupce" : "Vytvořit sloupec"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
