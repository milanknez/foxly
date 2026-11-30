"use client";

import React, { useState } from "react";
import {
  ShieldCheck,
  Check,
  Folder,
  FileSpreadsheet,
  X,
  Loader2,
} from "lucide-react";
import { Member, AppMeta, PERMISSION_LEVELS, PermissionLevel } from "../types";

interface UserPermissionsModalProps {
  member: Member;
  apps: AppMeta[];
  onClose: () => void;
  onSave: (payload: {
    role: string;
    allowedAppIds: string[];
    tablePermissions: Array<{ tableId: string; permissionLevel: PermissionLevel }>;
  }) => Promise<void>;
}

export function UserPermissionsModal({
  member,
  apps,
  onClose,
  onSave,
}: UserPermissionsModalProps) {
  const [selectedRole, setSelectedRole] = useState(member.role || "MEMBER");
  const [restrictApps, setRestrictApps] = useState(
    member.allowedAppIds && member.allowedAppIds.length > 0 && member.allowedAppIds.length < apps.length
  );
  const [selectedAppIds, setSelectedAppIds] = useState<string[]>(
    member.allowedAppIds && member.allowedAppIds.length > 0
      ? member.allowedAppIds
      : apps.map((a) => a.id)
  );

  const initialTablePerms: Record<string, PermissionLevel> = {};
  member.tablePermissions?.forEach((tp) => {
    initialTablePerms[tp.tableId] = tp.permissionLevel;
  });
  const [tablePermsMap, setTablePermsMap] = useState<Record<string, PermissionLevel>>(initialTablePerms);
  const [saving, setSaving] = useState(false);

  const handleBulkSetTablePerms = (level: PermissionLevel) => {
    const updated: Record<string, PermissionLevel> = {};
    apps.forEach((app) => {
      app.tables.forEach((t) => {
        updated[t.id] = level;
      });
    });
    setTablePermsMap(updated);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const permsArray = Object.entries(tablePermsMap).map(([tableId, permissionLevel]) => ({
        tableId,
        permissionLevel,
      }));
      await onSave({
        role: selectedRole,
        allowedAppIds: restrictApps ? selectedAppIds : [],
        tablePermissions: permsArray,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in zoom-in-95">
        {/* Hlavička modálu */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                Nastavení oprávnění: <span className="text-purple-600">{member.user.name}</span>
              </h3>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                {member.user.email} • {member.jobTitle || "Bez pozice"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Obsah modálu - scrollable */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1 text-xs">
          {/* Sekce 1: Firemní role */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider text-[11px]">
              1. Globální role v systému
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div
                onClick={() => setSelectedRole("ADMIN")}
                className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                  selectedRole === "ADMIN"
                    ? "border-purple-600 bg-purple-50/60 shadow-xs"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                <div className="font-bold text-slate-900 flex items-center justify-between">
                  <span>Správce (ADMIN)</span>
                  {selectedRole === "ADMIN" && <Check className="w-4 h-4 text-purple-600 stroke-[3]" />}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Plný přístup ke všem aplikacím, tabulkám, nastavení firmy i zaměstnancům.
                </p>
              </div>

              <div
                onClick={() => setSelectedRole("MEMBER")}
                className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                  selectedRole === "MEMBER"
                    ? "border-blue-600 bg-blue-50/60 shadow-xs"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                <div className="font-bold text-slate-900 flex items-center justify-between">
                  <span>Zaměstnanec (MEMBER)</span>
                  {selectedRole === "MEMBER" && <Check className="w-4 h-4 text-blue-600 stroke-[3]" />}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Standardní uživatel s přístupem pouze k povoleným aplikacím a tabulkám.
                </p>
              </div>

              <div
                onClick={() => setSelectedRole("VIEWER")}
                className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                  selectedRole === "VIEWER"
                    ? "border-amber-600 bg-amber-50/60 shadow-xs"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                <div className="font-bold text-slate-900 flex items-center justify-between">
                  <span>Čtenář (VIEWER)</span>
                  {selectedRole === "VIEWER" && <Check className="w-4 h-4 text-amber-600 stroke-[3]" />}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Pouze pasivní čtení dat bez oprávnění cokoliv vytvářet, upravovat nebo mazat.
                </p>
              </div>
            </div>
          </div>

          {/* Sekce 2: Omezení aplikací */}
          {selectedRole !== "ADMIN" && (
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <div>
                  <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                    2. Přístup k firemním aplikacím
                  </label>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Určete, které aplikace zaměstnanec uvidí ve svém postranním panelu a hlavičce.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRestrictApps(false);
                      setSelectedAppIds(apps.map((a) => a.id));
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      !restrictApps
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    Všechny aplikace
                  </button>
                  <button
                    type="button"
                    onClick={() => setRestrictApps(true)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      restrictApps
                        ? "bg-purple-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    Pouze vybrané
                  </button>
                </div>
              </div>

              {restrictApps && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  {apps.map((app) => {
                    const isChecked = selectedAppIds.includes(app.id);
                    return (
                      <label
                        key={app.id}
                        className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer select-none transition-colors ${
                          isChecked
                            ? "bg-white border-purple-300 text-slate-900 font-bold shadow-xs"
                            : "bg-transparent border-slate-200 text-slate-500 hover:bg-white"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedAppIds([...selectedAppIds, app.id]);
                            } else {
                              setSelectedAppIds(selectedAppIds.filter((id) => id !== app.id));
                            }
                          }}
                          className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
                        />
                        <span className="truncate">{app.name}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Sekce 3: Detailní matice oprávnění pro jednotlivé tabulky */}
          {selectedRole !== "ADMIN" && (
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                    3. Granulární práva per tabulka
                  </label>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Nastavte úroveň přístupu (Plný přístup, Čtení & zápis, Pouze vlastní záznamy, Pouze čtení, Bez přístupu).
                  </p>
                </div>

                {/* Hromadné akce */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Vše nastavit:</span>
                  <button
                    type="button"
                    onClick={() => handleBulkSetTablePerms("FULL_ACCESS")}
                    className="px-2 py-0.5 rounded text-[10px] bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold transition-colors cursor-pointer"
                  >
                    Plný přístup
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBulkSetTablePerms("READ_WRITE")}
                    className="px-2 py-0.5 rounded text-[10px] bg-blue-100 hover:bg-blue-200 text-blue-800 font-bold transition-colors cursor-pointer"
                  >
                    Čtení i zápis
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBulkSetTablePerms("OWN_RECORDS")}
                    className="px-2 py-0.5 rounded text-[10px] bg-amber-100 hover:bg-amber-200 text-amber-800 font-bold transition-colors cursor-pointer"
                  >
                    Vlastní záznamy
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBulkSetTablePerms("READ_ONLY")}
                    className="px-2 py-0.5 rounded text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold transition-colors cursor-pointer"
                  >
                    Pouze čtení
                  </button>
                </div>
              </div>

              {/* Seznam tabulek seskupených podle aplikací */}
              <div className="space-y-4">
                {apps.map((app) => {
                  const isAppDisabled = restrictApps && !selectedAppIds.includes(app.id);

                  return (
                    <div
                      key={app.id}
                      className={`rounded-xl border border-slate-200 overflow-hidden ${
                        isAppDisabled ? "opacity-40 bg-slate-50 pointer-events-none" : "bg-white"
                      }`}
                    >
                      <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                        <span className="font-bold text-slate-800 flex items-center gap-2">
                          <Folder className="w-4 h-4 text-purple-600" /> {app.name}
                        </span>
                        {isAppDisabled && (
                          <span className="text-[10px] font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                            Aplikace není tomuto uživateli povolena
                          </span>
                        )}
                      </div>

                      <div className="divide-y divide-slate-100">
                        {app.tables.map((table) => {
                          const currentLevel = tablePermsMap[table.id] || "FULL_ACCESS";

                          return (
                            <div
                              key={table.id}
                              className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50"
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                                  <FileSpreadsheet className="w-4 h-4" />
                                </div>
                                <div>
                                  <div className="font-bold text-slate-900">{table.name}</div>
                                  <div className="text-[10px] text-slate-400 font-mono">
                                    ID: {table.id.substring(0, 8)}...
                                  </div>
                                </div>
                              </div>

                              {/* Výběr oprávnění pro tuto tabulku */}
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {PERMISSION_LEVELS.map((lvl) => {
                                  const isSelected = currentLevel === lvl.key;
                                  const IconComp = lvl.icon;

                                  return (
                                    <button
                                      key={lvl.key}
                                      type="button"
                                      onClick={() =>
                                        setTablePermsMap({ ...tablePermsMap, [table.id]: lvl.key })
                                      }
                                      title={lvl.description}
                                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                                        isSelected
                                          ? `${lvl.badge} shadow-xs border-transparent`
                                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300"
                                      }`}
                                    >
                                      <IconComp className="w-3 h-3" />
                                      <span>{lvl.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Patička modálu */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            Zrušit
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Uložit oprávnění zaměstnance
          </button>
        </div>
      </div>
    </div>
  );
}
