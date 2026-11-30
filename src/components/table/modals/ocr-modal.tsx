"use client";

import React, { useState } from "react";
import { ScanText, X, Sparkles, Loader2, Check } from "lucide-react";

export interface ExtractedInvoiceData {
  supplier: string;
  invoiceNumber: string;
  ico: string;
  dic?: string;
  totalAmount: number;
  currency?: string;
  dueDate: string;
  issueDate?: string;
  variableSymbol: string;
  bankAccount?: string;
  sourceFile?: string;
}

interface OcrModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveRecord: (data: ExtractedInvoiceData) => Promise<void> | void;
}

export function OcrModal({ isOpen, onClose, onSaveRecord }: OcrModalProps) {
  const [ocrFile, setOcrFile] = useState<File | null>(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrResult, setOcrResult] = useState<ExtractedInvoiceData | null>(null);

  if (!isOpen) return null;

  const handleClose = () => {
    setOcrFile(null);
    setOcrResult(null);
    setOcrLoading(false);
    onClose();
  };

  const handleOcrUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ocrFile) return;

    setOcrLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", ocrFile);

      const res = await fetch("/api/ocr/invoice", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Chyba při vytěžování faktury");
      }

      const data = await res.json();
      setOcrResult(data.extracted);
    } catch (err: any) {
      alert(err.message || "Nepodařilo se vytěžit data z faktury.");
    } finally {
      setOcrLoading(false);
    }
  };

  const handleSave = async () => {
    if (!ocrResult) return;
    await onSaveRecord(ocrResult);
    handleClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-indigo-50/60">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ScanText className="w-4 h-4 text-indigo-600" /> Vytěžování faktury z PDF nebo obrázku (OCR)
          </h3>
          <button onClick={handleClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          {!ocrResult ? (
            <form onSubmit={handleOcrUpload} className="space-y-4">
              <p className="text-slate-600 leading-relaxed">
                Nahrajte fakturu ve formátu <strong>PDF</strong> nebo jako sken / fotografii (
                <strong>JPG, PNG</strong>). Systém automaticky vytěží dodavatele, IČO, číslo
                dokladu, variabilní symbol, částku a datum splatnosti.
              </p>

              <div className="border-2 border-dashed border-indigo-200 rounded-xl p-8 text-center bg-indigo-50/30 hover:border-indigo-400 transition-colors">
                <input
                  type="file"
                  accept=".pdf, .png, .jpg, .jpeg"
                  onChange={(e) => setOcrFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-100 file:text-indigo-800 hover:file:bg-indigo-200 cursor-pointer"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-3 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold cursor-pointer"
                >
                  Zrušit
                </button>
                <button
                  type="submit"
                  disabled={!ocrFile || ocrLoading}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                >
                  {ocrLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Vytěžuji text a fakturu...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" /> Spustit vytěžení faktury
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            /* Náhled vytěžených dat */
            <div className="space-y-4">
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg flex items-center justify-between">
                <span className="font-semibold">
                  Faktura úspěšně vytěžena! Zkontrolujte hodnoty před uložením:
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Dodavatel</span>
                  <input
                    type="text"
                    value={ocrResult.supplier}
                    onChange={(e) => setOcrResult({ ...ocrResult, supplier: e.target.value })}
                    className="w-full p-1.5 bg-white border rounded text-xs font-semibold mt-0.5"
                  />
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Číslo faktury</span>
                  <input
                    type="text"
                    value={ocrResult.invoiceNumber}
                    onChange={(e) => setOcrResult({ ...ocrResult, invoiceNumber: e.target.value })}
                    className="w-full p-1.5 bg-white border rounded text-xs font-semibold mt-0.5"
                  />
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">IČO</span>
                  <input
                    type="text"
                    value={ocrResult.ico}
                    onChange={(e) => setOcrResult({ ...ocrResult, ico: e.target.value })}
                    className="w-full p-1.5 bg-white border rounded text-xs font-semibold mt-0.5"
                  />
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Částka k úhradě</span>
                  <input
                    type="number"
                    value={ocrResult.totalAmount}
                    onChange={(e) => setOcrResult({ ...ocrResult, totalAmount: Number(e.target.value) })}
                    className="w-full p-1.5 bg-white border rounded text-xs font-bold text-blue-600 mt-0.5"
                  />
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Splatnost</span>
                  <input
                    type="date"
                    value={ocrResult.dueDate}
                    onChange={(e) => setOcrResult({ ...ocrResult, dueDate: e.target.value })}
                    className="w-full p-1.5 bg-white border rounded text-xs mt-0.5"
                  />
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Variabilní symbol</span>
                  <input
                    type="text"
                    value={ocrResult.variableSymbol}
                    onChange={(e) => setOcrResult({ ...ocrResult, variableSymbol: e.target.value })}
                    className="w-full p-1.5 bg-white border rounded text-xs mt-0.5"
                  />
                </div>
              </div>

              <div className="flex justify-between items-center pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setOcrResult(null)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold cursor-pointer"
                >
                  Zpět k výběru souboru
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" /> Uložit do tabulky
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
