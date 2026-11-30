"use client";

import React from "react";
import { Keyboard, X } from "lucide-react";

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ShortcutsModal({ isOpen, onClose }: ShortcutsModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in zoom-in-95">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-[#1e60f0]" />
            <h3 className="text-sm font-bold text-slate-900">Klávesové zkratky v tabulce</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 space-y-3">
          <p className="text-xs text-slate-500 mb-4">
            Používejte tyto zkratky pro bleskovou práci s daty a záznamy:
          </p>
          <div className="grid grid-cols-1 gap-2.5">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-xs font-medium text-slate-700">Uložit všechny rozpracované změny</span>
              <div className="flex items-center gap-1">
                <kbd className="px-2 py-1 text-[11px] font-mono font-bold bg-white border border-slate-300 rounded shadow-2xs text-slate-800">Ctrl</kbd>
                <span className="text-slate-400 text-xs">+</span>
                <kbd className="px-2 py-1 text-[11px] font-mono font-bold bg-white border border-slate-300 rounded shadow-2xs text-slate-800">S</kbd>
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-xs font-medium text-slate-700">Rychlé fulltextové vyhledávání</span>
              <div className="flex items-center gap-1">
                <kbd className="px-2 py-1 text-[11px] font-mono font-bold bg-white border border-slate-300 rounded shadow-2xs text-slate-800">Ctrl</kbd>
                <span className="text-slate-400 text-xs">+</span>
                <kbd className="px-2 py-1 text-[11px] font-mono font-bold bg-white border border-slate-300 rounded shadow-2xs text-slate-800">F</kbd>
                <span className="text-slate-400 text-xs mx-1">nebo</span>
                <kbd className="px-2 py-1 text-[11px] font-mono font-bold bg-white border border-slate-300 rounded shadow-2xs text-slate-800">/</kbd>
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-xs font-medium text-slate-700">Přidat nový řádek do tabulky</span>
              <div className="flex items-center gap-1">
                <kbd className="px-2 py-1 text-[11px] font-mono font-bold bg-white border border-slate-300 rounded shadow-2xs text-slate-800">Ctrl</kbd>
                <span className="text-slate-400 text-xs">+</span>
                <kbd className="px-2 py-1 text-[11px] font-mono font-bold bg-white border border-slate-300 rounded shadow-2xs text-slate-800">Enter</kbd>
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-xs font-medium text-slate-700">Zavřít otevřené okno / Zrušit výběr</span>
              <div className="flex items-center gap-1">
                <kbd className="px-2 py-1 text-[11px] font-mono font-bold bg-white border border-slate-300 rounded shadow-2xs text-slate-800">Escape</kbd>
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-xs font-medium text-slate-700">Otevřít tuto nápovědu klávesnice</span>
              <div className="flex items-center gap-1">
                <kbd className="px-2 py-1 text-[11px] font-mono font-bold bg-white border border-slate-300 rounded shadow-2xs text-slate-800">?</kbd>
              </div>
            </div>
          </div>
        </div>
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Rozumím
          </button>
        </div>
      </div>
    </div>
  );
}
