"use client";

import React from "react";
import {
  Building2,
  HardDrive,
  Globe,
  Mail,
  Phone,
  Upload,
  Loader2,
  Save,
} from "lucide-react";

export interface CompanyTabProps {
  storage: {
    usedFormatted: string;
    limitFormatted: string;
    percentage: number;
    usedBytes: number;
    limitBytes: number;
    fileCount: number;
  } | null;
  companyName: string;
  setCompanyName: (val: string) => void;
  primaryColor: string;
  setPrimaryColor: (val: string) => void;
  logoUrl: string;
  setLogoUrl: (val: string) => void;
  ico: string;
  setIco: (val: string) => void;
  dic: string;
  setDic: (val: string) => void;
  web: string;
  setWeb: (val: string) => void;
  street: string;
  setStreet: (val: string) => void;
  city: string;
  setCity: (val: string) => void;
  zipCode: string;
  setZipCode: (val: string) => void;
  email: string;
  setEmail: (val: string) => void;
  phone: string;
  setPhone: (val: string) => void;
  saving: boolean;
  handleSaveSettings: (e: React.FormEvent) => void;
  handleLogoFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function CompanyTab({
  storage,
  companyName,
  setCompanyName,
  primaryColor,
  setPrimaryColor,
  logoUrl,
  setLogoUrl,
  ico,
  setIco,
  dic,
  setDic,
  web,
  setWeb,
  street,
  setStreet,
  city,
  setCity,
  zipCode,
  setZipCode,
  email,
  setEmail,
  phone,
  setPhone,
  saving,
  handleSaveSettings,
  handleLogoFileUpload,
}: CompanyTabProps) {
  return (
    <form onSubmit={handleSaveSettings} className="space-y-6">
      {/* Karta: Využití diskového úložiště */}
      {storage && (
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <HardDrive className="w-4 h-4 text-blue-600" />
              <span>Diskové úložiště firmy (Přílohy a soubory)</span>
            </h2>
            <div className="text-xs font-bold text-slate-700">
              <span className="text-blue-600 font-mono">{storage.usedFormatted}</span>
              <span className="text-slate-400 font-normal"> / {storage.limitFormatted}</span>
              <span
                className={`ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  storage.percentage >= 90
                    ? "bg-red-100 text-red-700"
                    : storage.percentage >= 75
                    ? "bg-amber-100 text-amber-700"
                    : "bg-blue-100 text-blue-700"
                }`}
              >
                {storage.percentage} % zaplněno
              </span>
            </div>
          </div>

          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/60">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                storage.percentage >= 90
                  ? "bg-red-500"
                  : storage.percentage >= 75
                  ? "bg-amber-500"
                  : "bg-blue-600"
              }`}
              style={{ width: `${Math.max(storage.percentage, storage.usedBytes > 0 ? 1 : 0)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>
              Celkem uloženo <strong>{storage.fileCount}</strong> souborů v tabulkách a přílohách
            </span>
            <span>
              Zbývá volné místo:{" "}
              <strong className="text-slate-700">
                {Math.max(0, Number(((storage.limitBytes - storage.usedBytes) / (1024 * 1024)).toFixed(1)))} MB
              </strong>
            </span>
          </div>
        </div>
      )}

      {/* Sekce 1: Logo a název */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-2xs space-y-5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
          <Building2 className="w-4 h-4 text-blue-600" />
          <span>Identita firmy a Vlastní Logo</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Název firmy (zobrazuje se v hlavičce a dokladech)
            </label>
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="např. Moje Firma s.r.o."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Pokud není nastaveno logo, zobrazí se tento název firmy v hlavičce místo textu Foxly.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Primární barva brandingu
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="w-9 h-9 p-0.5 border border-slate-300 rounded-lg cursor-pointer"
              />
              <input
                type="text"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="w-28 px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Vlastní Logo */}
        <div className="border-t border-slate-100 pt-4 space-y-3">
          <label className="block text-xs font-semibold text-slate-700">
            Vlastní logo firmy (nahradí logo Foxly v levém horním rohu)
          </label>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            {/* Náhled loga */}
            <div className="h-14 w-44 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 flex items-center justify-center p-2 overflow-hidden shrink-0">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt="Náhled loga"
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <span className="text-[11px] text-slate-400 italic">Bez loga (text Foxly)</span>
              )}
            </div>

            {/* Možnosti zadání / nahrání */}
            <div className="flex-1 space-y-2 w-full">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="Vložte URL obrázku loga (https://...)"
                  className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
                {logoUrl && (
                  <button
                    type="button"
                    onClick={() => setLogoUrl("")}
                    className="px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-lg border border-rose-200 transition-colors cursor-pointer"
                  >
                    Odstranit
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer border border-slate-300 flex items-center gap-1.5 transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Nahrát obrázek loga (PNG, JPG, SVG)</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoFileUpload}
                    className="hidden"
                  />
                </label>
                <span className="text-[10px] text-slate-400">Doporučená výška: 32–48 px</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sekce 2: Fakturační a kontaktní údaje */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-2xs space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
          Fakturační a kontaktní údaje
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">IČO</label>
            <input
              type="text"
              value={ico}
              onChange={(e) => setIco(e.target.value)}
              placeholder="12345678"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">DIČ</label>
            <input
              type="text"
              value={dic}
              onChange={(e) => setDic(e.target.value)}
              placeholder="CZ12345678"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Webová stránka</label>
            <div className="relative">
              <Globe className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={web}
                onChange={(e) => setWeb(e.target.value)}
                placeholder="https://www.firma.cz"
                className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Ulice a číslo</label>
            <input
              type="text"
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              placeholder="Václavské náměstí 1"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Město</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Praha 1"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">PSČ</label>
            <input
              type="text"
              value={zipCode}
              onChange={(e) => setZipCode(e.target.value)}
              placeholder="110 00"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Kontaktní e-mail</label>
            <div className="relative">
              <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="info@firma.cz"
                className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Telefon</label>
            <div className="relative">
              <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+420 777 123 456"
                className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Uložit veškeré údaje firmy</span>
        </button>
      </div>
    </form>
  );
}
