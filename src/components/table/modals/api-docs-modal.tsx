"use client";

import React from "react";
import Link from "next/link";
import { Code, X, Copy, Key } from "lucide-react";

interface Column {
  id: string;
  key: string;
  label?: string;
  name?: string;
}

interface ApiDocsModalProps {
  isOpen: boolean;
  onClose: () => void;
  table: {
    id: string;
    name: string;
  };
  columns: Column[];
  workspaceSlug: string;
  onToast: (msg: string, type?: "success" | "error" | "info") => void;
}

export function ApiDocsModal({
  isOpen,
  onClose,
  table,
  columns,
  workspaceSlug,
  onToast,
}: ApiDocsModalProps) {
  if (!isOpen) return null;

  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3005";
  const primaryColKey = columns[0]?.key || "nazev";

  const curlExample = `curl -X POST "${origin}/api/v1/tables/${table.id}/records" \\
  -H "Authorization: Bearer <VÁŠ_API_TOKEN>" \\
  -H "Content-Type: application/json" \\
  -d '{"data": {"${primaryColKey}": "Nová hodnota"}}'`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <Code className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Veřejné REST API & AI Přístup pro &quot;{table.name}&quot;
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <p className="text-xs text-slate-600 leading-relaxed">
            Tuto tabulku můžete plně ovládat a číst přes zabezpečené REST API pomocí svého firemního API tokenu. Vhodné pro napojení ChatGPT Custom GPT, Claude, Make.com, n8n nebo vašich interních skriptů.
          </p>

          {/* ID Tabulky */}
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Unikátní ID této tabulky (tableId)
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-slate-800 select-all">
                {table.id}
              </span>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(table.id);
                  onToast("Table ID zkopírováno do schránky", "success");
                }}
                className="p-1 hover:bg-slate-200 rounded text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                title="Kopírovat ID tabulky"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* REST API Endpoints */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Dostupné API endpointy
            </h4>
            <div className="space-y-1.5 text-xs font-mono">
              <div className="p-2.5 rounded-lg bg-slate-900 text-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-emerald-400 font-bold mr-2">GET</span>
                  <span className="text-slate-300">/api/v1/tables/{table.id}/records</span>
                </div>
                <span className="text-[10px] font-sans text-slate-400">Čtení dat</span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-900 text-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-blue-400 font-bold mr-2">POST</span>
                  <span className="text-slate-300">/api/v1/tables/{table.id}/records</span>
                </div>
                <span className="text-[10px] font-sans text-slate-400">Nový záznam</span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-900 text-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-amber-400 font-bold mr-2">PATCH</span>
                  <span className="text-slate-300">/api/v1/tables/{table.id}/records/&#123;recordId&#125;</span>
                </div>
                <span className="text-[10px] font-sans text-slate-400">Úprava záznamu</span>
              </div>
            </div>
          </div>

          {/* Ukázka cURL dotazu */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Příklad volání cURL
              </h4>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(curlExample);
                  onToast("cURL ukázka zkopírována do schránky", "success");
                }}
                className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3" /> Kopírovat cURL
              </button>
            </div>
            <pre className="p-3 bg-slate-900 text-slate-100 rounded-xl text-[11px] font-mono overflow-x-auto select-all leading-relaxed">
{curlExample}
            </pre>
          </div>
        </div>

        <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <Link
            href={`/${workspaceSlug}/settings`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
          >
            <Key className="w-3.5 h-3.5" />
            <span>Spravovat a vytvořit API klíče v Nastavení</span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Zavřít
          </button>
        </div>
      </div>
    </div>
  );
}
