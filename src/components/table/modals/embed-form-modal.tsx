"use client";

import React, { useState } from "react";
import { Share2, X, Globe, Copy, ExternalLink, SlidersHorizontal, Loader2, Check } from "lucide-react";

interface Column {
  id: string;
  key: string;
  label?: string;
  name?: string;
}

interface EmbedFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  tableId: string;
  tableName: string;
  columns: Column[];
  isFormPublic: boolean;
  shareToken: string | null;
  onStatusChange: (isPublic: boolean, shareToken?: string) => void;
  onToast: (msg: string, type?: "success" | "error" | "info") => void;
}

export function EmbedFormModal({
  isOpen,
  onClose,
  tableId,
  tableName,
  columns,
  isFormPublic,
  shareToken,
  onStatusChange,
  onToast,
}: EmbedFormModalProps) {
  const [formTitle, setFormTitle] = useState(tableName);
  const [formDescription, setFormDescription] = useState("");
  const [formFields, setFormFields] = useState<string[]>(columns.map((c) => c.key));
  const [savingFormShare, setSavingFormShare] = useState(false);

  if (!isOpen) return null;

  const handleTogglePublicForm = async (newStatus: boolean) => {
    setSavingFormShare(true);
    try {
      const res = await fetch(`/api/tables/${tableId}/public-form`, {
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
        onStatusChange(data.isPublic, data.shareToken);
        onToast(
          newStatus
            ? "Webový formulář byl úspěšně zveřejněn!"
            : "Zveřejnění webového formuláře bylo zrušeno.",
          "success"
        );
      } else {
        onToast(data.error || "Chyba při změně stavu formuláře", "error");
      }
    } catch (err) {
      console.error(err);
      onToast("Chyba spojení se serverem", "error");
    } finally {
      setSavingFormShare(false);
    }
  };

  const handleSaveFormSettings = async () => {
    setSavingFormShare(true);
    try {
      const res = await fetch(`/api/tables/${tableId}/public-form`, {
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
        if (data.shareToken) onStatusChange(isFormPublic, data.shareToken);
        onToast("Nastavení formuláře bylo úspěšně uloženo.", "success");
      } else {
        onToast(data.error || "Chyba při ukládání nastavení", "error");
      }
    } catch (err) {
      console.error(err);
      onToast("Chyba spojení se serverem", "error");
    } finally {
      setSavingFormShare(false);
    }
  };

  const iframeSnippet = shareToken
    ? `<iframe src="${typeof window !== "undefined" ? window.location.origin : ""}/share/form/${shareToken}" width="100%" height="650" frameborder="0" style="border:none;border-radius:8px;"></iframe>`
    : "";

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Hlavička */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Share2 className="w-4 h-4 text-emerald-600" /> Zveřejnění webového formuláře na web (Iframe & Odkaz)
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-200/50 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-xs overflow-y-auto">
          {/* Stavový box (Aktivní / Neaktivní) */}
          <div
            className={`p-4 rounded-xl border flex items-center justify-between gap-4 transition-all ${
              isFormPublic
                ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                : "bg-slate-50 border-slate-200 text-slate-700"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  isFormPublic
                    ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                    : "bg-slate-200 text-slate-500"
                }`}
              >
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-sm flex items-center gap-2">
                  {isFormPublic ? "Formulář je aktivní a zveřejněný" : "Formulář je aktuálně vypnutý"}
                  {isFormPublic && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                      Veřejný
                    </span>
                  )}
                </div>
                <div className="text-[11px] opacity-80 mt-0.5">
                  {isFormPublic
                    ? "Návštěvníci mohou odesílat data přímo do vaší tabulky."
                    : "Odkaz ani Iframe formulář není přístupný veřejnosti."}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={savingFormShare}
              onClick={() => handleTogglePublicForm(!isFormPublic)}
              className={`px-4 py-2 rounded-xl font-bold text-xs shadow-sm transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                isFormPublic
                  ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20"
              }`}
            >
              {savingFormShare ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : isFormPublic ? (
                "Zrušit zveřejnění"
              ) : (
                "Zveřejnit formulář"
              )}
            </button>
          </div>

          {/* Sekce pro aktivní formulář: Odkaz a Iframe kód */}
          {isFormPublic && shareToken ? (
            <>
              {/* Přímý odkaz */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Přímý veřejný odkaz na formulář
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={`${typeof window !== "undefined" ? window.location.origin : ""}/share/form/${shareToken}`}
                    className="flex-1 p-2.5 font-mono text-[11px] bg-slate-50 text-slate-800 rounded-lg border border-slate-300 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const url = `${typeof window !== "undefined" ? window.location.origin : ""}/share/form/${shareToken}`;
                      navigator.clipboard.writeText(url);
                      onToast("Odkaz zkopírován do schránky!", "success");
                    }}
                    className="px-3 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" /> Kopírovat
                  </button>
                  <a
                    href={`/share/form/${shareToken}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-2.5 bg-blue-50 hover:bg-blue-100 text-[#1e60f0] border border-blue-200 rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    Otevřít <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* HTML Iframe kód */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  HTML kód pro vložení na web (Iframe – WordPress, Webflow, Shoptet)
                </label>
                <div className="relative">
                  <textarea
                    readOnly
                    rows={3}
                    value={iframeSnippet}
                    className="w-full p-3 font-mono text-[11px] bg-slate-900 text-emerald-400 rounded-xl border border-slate-800 focus:outline-none leading-relaxed"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(iframeSnippet);
                      onToast("HTML kód iframe zkopírován!", "success");
                    }}
                    className="absolute top-2.5 right-2.5 px-2.5 py-1.5 bg-white/20 hover:bg-white/30 text-white rounded-lg text-[10px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> Kopírovat kód
                  </button>
                </div>
              </div>

              {/* Přizpůsobení formuláře */}
              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" /> Přizpůsobení formuláře
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nadpis formuláře</label>
                    <input
                      type="text"
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder="např. Kontaktní formulář"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Popis formuláře</label>
                    <input
                      type="text"
                      value={formDescription}
                      onChange={(e) => setFormDescription(e.target.value)}
                      placeholder="Instrukce pro vyplnění..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Zobrazit pole ve formuláři ({formFields.length}/{columns.length})
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl max-h-36 overflow-y-auto">
                    {columns.map((c) => {
                      const isChecked = formFields.includes(c.key);
                      return (
                        <label
                          key={c.id}
                          className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer select-none"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFormFields([...formFields, c.key]);
                              } else {
                                setFormFields(formFields.filter((k) => k !== c.key));
                              }
                            }}
                            className="w-3.5 h-3.5 rounded text-blue-600 cursor-pointer"
                          />
                          <span className="truncate">{c.label || c.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    disabled={savingFormShare}
                    onClick={handleSaveFormSettings}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {savingFormShare ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                    Uložit nastavení formuláře
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-6 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-3">
              <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto">
                <Share2 className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900">Vytvořte si veřejný webový formulář</h4>
                <p className="text-slate-500 text-[11px] max-w-sm mx-auto mt-1 leading-relaxed">
                  Zveřejněním získáte odkaz a HTML iframe kód. Každý návštěvník vašeho webu bude moci formulář vyplnit a data se automaticky zapíší jako nový záznam do této tabulky.
                </p>
              </div>
              <button
                type="button"
                disabled={savingFormShare}
                onClick={() => handleTogglePublicForm(true)}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition-all shadow-md shadow-emerald-600/20 inline-flex items-center gap-2 cursor-pointer"
              >
                {savingFormShare ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Globe className="w-4 h-4" />
                )}
                Zveřejnit formulář jedním kliknutím
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
