"use client";

import React from "react";
import { Puzzle, Loader2, Save } from "lucide-react";

export interface PluginItem {
  id: string;
  name: string;
  desc?: string;
  description?: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  badge?: string;
}

export interface PluginsTabProps {
  availablePlugins: PluginItem[];
  enabledPlugins: string[];
  onTogglePlugin: (pluginId: string) => void;
  handleSaveSettings: (e: React.FormEvent) => void;
  saving: boolean;
}

export function PluginsTab({
  availablePlugins,
  enabledPlugins,
  onTogglePlugin,
  handleSaveSettings,
  saving,
}: PluginsTabProps) {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-2xs">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Puzzle className="w-4 h-4 text-blue-600" />
              <span>Dostupná rozšíření a pluginy</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Aktivujte si funkce, které vaše firma potřebuje. Vše lze kdykoli zapnout nebo vypnout.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSaveSettings}
            disabled={saving}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Uložit stav pluginů</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {availablePlugins.map((plug) => {
          const IconComponent = plug.icon;
          const isEnabled = enabledPlugins.includes(plug.id);

          return (
            <div
              key={plug.id}
              className={`bg-white rounded-xl p-5 border transition-all flex flex-col justify-between ${
                isEnabled
                  ? "border-blue-300 shadow-sm ring-1 ring-blue-500/10"
                  : "border-slate-200 hover:border-slate-300 opacity-90"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2.5">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-white shrink-0 shadow-xs"
                      style={{ backgroundColor: plug.color }}
                    >
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <span>{plug.name}</span>
                        {plug.badge && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                            {plug.badge}
                          </span>
                        )}
                      </h3>
                    </div>
                  </div>

                  {/* Přepínač Toggle */}
                  <label className="relative inline-flex items-center cursor-pointer select-none shrink-0">
                    <input
                      type="checkbox"
                      checked={isEnabled}
                      onChange={() => onTogglePlugin(plug.id)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed">{plug.description || plug.desc}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-400">
                  Stav:{" "}
                  <strong className={isEnabled ? "text-emerald-600" : "text-slate-500"}>
                    {isEnabled ? "Aktivní" : "Vypnuto"}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => onTogglePlugin(plug.id)}
                  className="text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
                >
                  {isEnabled ? "Deaktivovat" : "Zapnout rozšíření"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
