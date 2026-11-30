"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  Check,
  Dices,
  Lock,
  Loader2,
  RotateCcw,
  Save,
  Upload,
  User,
} from "lucide-react";
import { ANIMATED_AVATAR_PRESETS, getRandomAnimatedAvatar } from "@/lib/avatars";

export interface ProfileTabProps {
  currentUser?: { email?: string } | null;
  profileName: string;
  setProfileName: (val: string) => void;
  profileAvatar: string;
  setProfileAvatar: (val: string) => void;
  currentPassword: string;
  setCurrentPassword: (val: string) => void;
  newPassword: string;
  setNewPassword: (val: string) => void;
  confirmPassword: string;
  setConfirmPassword: (val: string) => void;
  profileError: string | null;
  profileSuccess: boolean;
  profileSaving: boolean;
  handleSaveProfile: (e: React.FormEvent) => void;
  handleAvatarFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function ProfileTab({
  currentUser,
  profileName,
  setProfileName,
  profileAvatar,
  setProfileAvatar,
  currentPassword,
  setCurrentPassword,
  newPassword,
  setNewPassword,
  confirmPassword,
  setConfirmPassword,
  profileError,
  profileSuccess,
  profileSaving,
  handleSaveProfile,
  handleAvatarFileUpload,
}: ProfileTabProps) {
  const [avatarCategory, setAvatarCategory] = useState<string>("all");

  return (
    <form onSubmit={handleSaveProfile} className="space-y-6">
      {profileError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-800 flex items-center gap-2 text-xs">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{profileError}</span>
        </div>
      )}

      {profileSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 flex items-center gap-2 text-xs">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Váš profil a heslo byly úspěšně uloženy!</span>
        </div>
      )}

      {/* Karta 1: Profil a Avatar */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-2xs space-y-5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
          <User className="w-4 h-4 text-blue-600" />
          <span>Osobní profil a Avatar</span>
        </h2>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-4 bg-slate-50 rounded-xl border border-slate-200">
          {/* Náhled avataru */}
          <div className="relative shrink-0">
            {profileAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profileAvatar}
                alt="Profilový avatar"
                className="w-20 h-20 rounded-full object-cover ring-2 ring-blue-500 shadow-sm"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-700 text-white flex items-center justify-center font-bold text-2xl ring-2 ring-slate-200 shadow-sm">
                <User className="w-10 h-10 text-white/90" />
              </div>
            )}

            {profileAvatar && (
              <button
                type="button"
                onClick={() => setProfileAvatar("")}
                title="Obnovit výchozí avatar"
                className="absolute -top-1 -right-1 p-1 bg-white hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-full border border-slate-200 shadow-xs cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const rand = getRandomAnimatedAvatar(avatarCategory === "all" ? undefined : avatarCategory);
                  setProfileAvatar(rand);
                }}
                className="px-3.5 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg text-xs font-bold cursor-pointer transition-all flex items-center gap-1.5 shadow-sm active:scale-95"
              >
                <Dices className="w-3.5 h-3.5" />
                <span>🎲 Náhodný animovaný avatar</span>
              </button>

              <label className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg text-xs text-slate-700 font-medium cursor-pointer transition-colors flex items-center gap-1.5 shadow-2xs">
                <Upload className="w-3.5 h-3.5 text-slate-500" />
                <span>Vlastní soubor</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarFileUpload}
                  className="hidden"
                />
              </label>

              {profileAvatar && (
                <button
                  type="button"
                  onClick={() => setProfileAvatar("")}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors flex items-center gap-1 cursor-pointer font-medium"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Výchozí</span>
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              Klikněte na „Náhodný animovaný avatar“ pro vygenerování nové postavičky, nebo vyberte z přednastavených níže:
            </p>
          </div>
        </div>

        {/* Rychlé předvolby animovaných avatarů */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
              Výběr z animovaných postaviček & robotů:
            </span>
            <div className="flex gap-1 text-[11px]">
              {[
                { id: "all", label: "Vše" },
                { id: "characters", label: "Postavy" },
                { id: "robots", label: "Roboti" },
                { id: "adventurers", label: "Dobrodruzi" },
                { id: "emoji", label: "Emoji" },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setAvatarCategory(cat.id)}
                  className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
                    avatarCategory === cat.id
                      ? "bg-blue-600 text-white font-bold"
                      : "text-slate-500 hover:bg-slate-200/60"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
            {ANIMATED_AVATAR_PRESETS.filter(
              (av) => avatarCategory === "all" || av.category === avatarCategory
            ).map((av) => (
              <button
                type="button"
                key={av.id}
                onClick={() => setProfileAvatar(av.url)}
                title={av.label}
                className={`relative rounded-full overflow-hidden transition-all p-0.5 cursor-pointer hover:scale-110 ${
                  profileAvatar === av.url
                    ? "ring-3 ring-blue-600 shadow-md scale-105"
                    : "ring-1 ring-slate-200 hover:ring-blue-300 opacity-85 hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={av.url}
                  alt={av.label}
                  className="w-12 h-12 rounded-full object-cover bg-slate-100"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Jméno a email */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Jméno a příjmení <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              placeholder="Vaše jméno a příjmení"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Přihlašovací e-mail
            </label>
            <input
              type="email"
              disabled
              value={currentUser?.email || ""}
              className="w-full px-3 py-2 border border-slate-200 bg-slate-100 text-slate-500 rounded-lg cursor-not-allowed"
            />
          </div>
        </div>
      </div>

      {/* Karta 2: Změna hesla */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-2xs space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
          <Lock className="w-4 h-4 text-amber-600" />
          <span>Zabezpečení účtu a Změna hesla</span>
        </h2>

        <p className="text-xs text-slate-500 leading-relaxed">
          Pokud si přejete změnit Vaše heslo, vyplňte stávající heslo a zadejte nové heslo o délce minimálně 6 znaků.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Současné heslo
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Nové heslo
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimálně 6 znaků"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Potvrzení nového hesla
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Zopakujte nové heslo"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
            />
          </div>
        </div>
      </div>

      {/* Tlačítko uložit */}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={profileSaving}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {profileSaving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          <span>Uložit můj profil a heslo</span>
        </button>
      </div>
    </form>
  );
}
