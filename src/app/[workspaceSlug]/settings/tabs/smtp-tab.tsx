"use client";

import React from "react";
import { Mail, Send, Loader2, Save } from "lucide-react";

export interface SmtpTabProps {
  smtpHost: string;
  setSmtpHost: (val: string) => void;
  smtpPort: string | number;
  setSmtpPort: (val: string | number) => void;
  smtpUser: string;
  setSmtpUser: (val: string) => void;
  smtpPass: string;
  setSmtpPass: (val: string) => void;
  smtpSecure: boolean;
  setSmtpSecure: (val: boolean) => void;
  smtpFromEmail: string;
  setSmtpFromEmail: (val: string) => void;
  smtpFromName: string;
  setSmtpFromName: (val: string) => void;
  saving: boolean;
  handleSaveSettings: (e: React.FormEvent) => void;
  testingSmtp: boolean;
  testEmailRecipient: string;
  setTestEmailRecipient: (val: string) => void;
  handleTestSmtp: () => void;
}

export function SmtpTab({
  smtpHost,
  setSmtpHost,
  smtpPort,
  setSmtpPort,
  smtpUser,
  setSmtpUser,
  smtpPass,
  setSmtpPass,
  smtpSecure,
  setSmtpSecure,
  smtpFromEmail,
  setSmtpFromEmail,
  smtpFromName,
  setSmtpFromName,
  saving,
  handleSaveSettings,
  testingSmtp,
  testEmailRecipient,
  setTestEmailRecipient,
  handleTestSmtp,
}: SmtpTabProps) {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Mail className="w-4 h-4 text-blue-600" />
              <span>Konfigurace vlastního SMTP serveru</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              Nastavte firemní odchozí poštovní server pro automatizované odesílání e-mailů a notifikací (včetně PDF a souborů z tabulek) ve workflow pravidlech.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-2">
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">
              SMTP Host server *
            </label>
            <input
              type="text"
              value={smtpHost}
              onChange={(e) => setSmtpHost(e.target.value)}
              placeholder="např. smtp.gmail.com, smtp.seznam.cz nebo mail.firma.cz"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Port *
            </label>
            <input
              type="number"
              value={smtpPort}
              onChange={(e) => setSmtpPort(e.target.value)}
              placeholder="587 nebo 465"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Přihlašovací jméno / Uživatel (Username)
            </label>
            <input
              type="text"
              value={smtpUser}
              onChange={(e) => setSmtpUser(e.target.value)}
              placeholder="info@firma.cz"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Heslo (Password / Aplikační heslo)
            </label>
            <input
              type="password"
              value={smtpPass}
              onChange={(e) => setSmtpPass(e.target.value)}
              placeholder="••••••••••••"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <input
            type="checkbox"
            id="smtp_sec"
            checked={smtpSecure}
            onChange={(e) => setSmtpSecure(e.target.checked)}
            className="w-4 h-4 rounded text-blue-600 cursor-pointer"
          />
          <label htmlFor="smtp_sec" className="text-xs text-slate-700 font-medium cursor-pointer">
            Použít zabezpečení SSL / TLS (obvykle pro port 465; pro port 587 nechte odškrtnuto pro STARTTLS)
          </label>
        </div>

        <div className="border-t border-slate-100 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Výchozí odesílatel (From E-mail) *
            </label>
            <input
              type="email"
              value={smtpFromEmail}
              onChange={(e) => setSmtpFromEmail(e.target.value)}
              placeholder="noreply@firma.cz nebo info@firma.cz"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Jméno odesílatele (From Name)
            </label>
            <input
              type="text"
              value={smtpFromName}
              onChange={(e) => setSmtpFromName(e.target.value)}
              placeholder="např. Fakturace Foxly nebo Firma s.r.o."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={handleSaveSettings}
            disabled={saving}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all shadow-md shadow-blue-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Uložit konfiguraci SMTP</span>
          </button>
        </div>
      </div>

      {/* Testovací odeslání */}
      <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 text-xs space-y-3">
        <h3 className="font-bold text-slate-800 flex items-center gap-1.5">
          <Send className="w-3.5 h-3.5 text-slate-600" />
          <span>Test spojení a odeslání e-mailu</span>
        </h3>
        <p className="text-slate-500 leading-relaxed">
          Zadejte svou e-mailovou adresu pro ověření funkčnosti zadaného SMTP serveru. Systém odešle testovací zprávu.
        </p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-md pt-1">
          <input
            type="email"
            value={testEmailRecipient}
            onChange={(e) => setTestEmailRecipient(e.target.value)}
            placeholder="vas@email.cz"
            className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleTestSmtp}
            disabled={testingSmtp || !testEmailRecipient}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50 cursor-pointer"
          >
            {testingSmtp ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>Odeslat test</span>
          </button>
        </div>
      </div>
    </div>
  );
}
