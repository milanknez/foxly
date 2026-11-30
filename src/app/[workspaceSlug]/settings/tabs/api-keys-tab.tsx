"use client";

import React from "react";
import {
  Key,
  Plus,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Loader2,
  ShieldCheck,
  Clock,
  Sparkles,
} from "lucide-react";

export interface ApiKeyItem {
  id: string;
  name: string;
  keyPrefix?: string;
  maskedKey?: string;
  createdAt: string;
  expiresAt: string | null;
  lastUsedAt?: string | null;
  permissions?: string[];
}

export interface ApiKeysTabProps {
  apiKeys: ApiKeyItem[];
  isLoadingApiKeys: boolean;
  isCreatingKey: boolean;
  setIsCreatingKey: (val: boolean) => void;
  newKeyName: string;
  setNewKeyName: (val: string) => void;
  newKeyExpiration: "never" | "30" | "90" | "365";
  setNewKeyExpiration: (val: "never" | "30" | "90" | "365") => void;
  handleCreateApiKey: (e: React.FormEvent) => void;
  newlyCreatedToken: string | null;
  setNewlyCreatedToken: (val: string | null) => void;
  copiedToken: boolean;
  setCopiedToken: (val: boolean) => void;
  handleRevokeApiKey: (keyId: string, keyName: string) => void;
}

export function ApiKeysTab({
  apiKeys,
  isLoadingApiKeys,
  isCreatingKey,
  setIsCreatingKey,
  newKeyName,
  setNewKeyName,
  newKeyExpiration,
  setNewKeyExpiration,
  handleCreateApiKey,
  newlyCreatedToken,
  setNewlyCreatedToken,
  copiedToken,
  setCopiedToken,
  handleRevokeApiKey,
}: ApiKeysTabProps) {
  return (
    <div className="space-y-6">
      {/* Úvodní banner */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Key className="w-4 h-4 text-emerald-600" />
              <span>Firemní REST API & AI Přístupové Tokeny</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              Vytvořte zabezpečené API klíče s volitelnou nebo neomezenou platností. Pomocí nich můžete propojit své tabulky s AI agenty (ChatGPT, Claude, n8n, Make.com) nebo vlastními aplikacemi pro automatické čtení a zápis záznamů.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setIsCreatingKey(true);
              setNewlyCreatedToken(null);
            }}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Vytvořit nový API klíč</span>
          </button>
        </div>

        {/* Modální okno pro vygenerovaný token */}
        {newlyCreatedToken && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 space-y-5 animate-in zoom-in-95">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                  <Key className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <h3 className="text-base font-bold text-slate-900">API klíč byl úspěšně vygenerován</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Zkopírujte si tento token ihned. Z bezpečnostních důvodů jej ukládáme pouze v šifrované podobě (SHA-256 hash) a po zavření již nebude možné jej znovu zobrazit.
                  </p>
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
                  <span>Váš tajný API token:</span>
                  {copiedToken && (
                    <span className="text-emerald-600 font-bold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Zkopírováno!
                    </span>
                  )}
                </div>
                <div className="font-mono text-xs bg-white p-3 border border-slate-300 rounded-lg text-slate-900 break-all select-all font-semibold shadow-inner">
                  {newlyCreatedToken}
                </div>
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-800">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p>
                  Token bezpečně uložte do konfigurace Vašeho AI asistenta nebo do proměnných prostředí (.env).
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(newlyCreatedToken);
                    setCopiedToken(true);
                    setTimeout(() => setCopiedToken(false), 2500);
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
                >
                  {copiedToken ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedToken ? "Zkopírováno!" : "Kopírovat token"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewlyCreatedToken(null);
                    setCopiedToken(false);
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  Mám uloženo, zavřít
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Formulář pro vytvoření nového tokenu */}
        {isCreatingKey && (
          <form
            onSubmit={handleCreateApiKey}
            className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4 animate-in fade-in"
          >
            <div className="text-xs font-bold text-slate-800 flex items-center justify-between">
              <span>Generování nového API klíče</span>
              <button
                type="button"
                onClick={() => setIsCreatingKey(false)}
                className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                Zrušit
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Název klíče / Popis využití
                </label>
                <input
                  type="text"
                  required
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="např. AI Agent Zakázky, Make.com automatizace"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Platnost tokenu
                </label>
                <select
                  value={newKeyExpiration}
                  onChange={(e) => setNewKeyExpiration(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
                >
                  <option value="30">30 dní</option>
                  <option value="90">90 dní (3 měsíce)</option>
                  <option value="365">1 rok</option>
                  <option value="never">Neomezená platnost (Permanentní)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsCreatingKey(false)}
                className="px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Storno
              </button>
              <button
                type="submit"
                disabled={!newKeyName.trim()}
                className="px-4 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-sm transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Vygenerovat klíč</span>
              </button>
            </div>
          </form>
        )}

        {/* Tabulka aktivních API klíčů */}
        <div className="overflow-x-auto">
          {isLoadingApiKeys ? (
            <div className="py-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
              <span>Načítám seznam API tokenů...</span>
            </div>
          ) : apiKeys.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <Key className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <span>Zatím nemáte vytvořen žádný API klíč.</span>
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Název / Popis</th>
                  <th className="py-2.5 px-3">Prefix klíče</th>
                  <th className="py-2.5 px-3">Vytvořeno</th>
                  <th className="py-2.5 px-3">Expirace</th>
                  <th className="py-2.5 px-3 text-right">Akce</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {apiKeys.map((key) => (
                  <tr key={key.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-3 font-semibold text-slate-800">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{key.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-500">
                      {key.maskedKey || key.keyPrefix || "••••••••"}
                    </td>
                    <td className="py-3 px-3 text-slate-500">
                      {new Date(key.createdAt).toLocaleDateString("cs-CZ")}
                    </td>
                    <td className="py-3 px-3 text-slate-500">
                      {key.expiresAt ? (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-amber-500" />
                          {new Date(key.expiresAt).toLocaleDateString("cs-CZ")}
                        </span>
                      ) : (
                        <span className="text-emerald-700 font-medium">Neomezená</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleRevokeApiKey(key.id, key.name)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        title="Zneplatnit a smazat API token"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
