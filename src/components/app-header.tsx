"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { FoxIcon } from "./foxly-logo";
import {
  Terminal,
  ChevronDown,
  Bell,
  Grid,
  LogOut,
  Users,
  Shield,
  Layers,
  Check,
  Plus,
  HelpCircle,
  FileSpreadsheet,
  ScanText,
  SlidersHorizontal,
  X,
  Building2,
  Puzzle,
  Download,
  User,
  Key,
  Menu,
  Search,
  LayoutDashboard,
  Table2,
  Loader2,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import UserProfileModal from "@/components/user-profile-modal";
import HelpCenterModal from "@/components/help-center-modal";

interface AppTableItem {
  id: string;
  name: string;
}

interface WorkspaceApp {
  id: string;
  name: string;
  color?: string;
  tables: AppTableItem[];
  dashboards: AppTableItem[];
}

interface AppHeaderProps {
  workspace: {
    id: string;
    name: string;
    slug: string;
    logoUrl?: string | null;
    apps: WorkspaceApp[];
  };
  user: { name: string; email: string; avatarUrl?: string | null };
  userRole: string;
  /** Na mobilu otevře postranní navigaci. */
  onMenuClick?: () => void;
}

export default function AppHeader({
  workspace,
  user,
  userRole,
  onMenuClick,
}: AppHeaderProps) {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  const routeAppId = segments[1] && segments[1] !== "users" ? segments[1] : null;
  const routeTableId = segments[2] && segments[2] !== "dashboard" ? segments[2] : null;

  const currentApp =
    workspace.apps.find((a) => a.id === routeAppId) || workspace.apps[0];
  const currentTable =
    currentApp?.tables.find((t) => t.id === routeTableId) ||
    currentApp?.tables[0];

  const router = useRouter();
  const [isAppSwitcherOpen, setIsAppSwitcherOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [userName, setUserName] = useState(user.name);
  const [userAvatar, setUserAvatar] = useState(user.avatarUrl || "");
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [recordResults, setRecordResults] = useState<{ id: string; label: string }[]>([]);
  const searchRef = useRef<HTMLDivElement>(null);
  const openTable = currentApp?.tables.find((t) => t.id === routeTableId);

  useEffect(() => {
    const query = searchQuery.trim().toLocaleLowerCase("cs");
    if (!query || !openTable) {
      setRecordResults([]);
      setSearchLoading(false);
      return;
    }
    let active = true;
    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      try {
        const response = await fetch(`/api/tables/${openTable.id}/records`);
        const payload = await response.json();
        if (!response.ok) return;
        const matches = (payload.records || []).flatMap((record: any) => {
          const values = record.data && typeof record.data === "object" ? Object.values(record.data) : [];
          const label = values.map((value: any) => typeof value === "string" || typeof value === "number" ? String(value) : "").filter(Boolean).join(" · ");
          return label.toLocaleLowerCase("cs").includes(query) ? [{ id: record.id, label: label || "Záznam" }] : [];
        }).slice(0, 8);
        if (active) setRecordResults(matches);
      } catch {
        if (active) setRecordResults([]);
      } finally {
        if (active) setSearchLoading(false);
      }
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [searchQuery, openTable?.id]);

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!searchRef.current?.contains(event.target as Node)) setSearchOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  // Spolehlivé odhlášení
  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (e) {
      console.error("Logout error:", e);
    }
    window.location.href = "/login";
  };

  // Přepnutí aplikace
  const handleSwitchApp = (app: WorkspaceApp) => {
    setIsAppSwitcherOpen(false);
    if (app.tables.length > 0) {
      router.push(`/${workspace.slug}/${app.id}/${app.tables[0].id}`);
    } else {
      router.push(`/${workspace.slug}/${app.id}`);
    }
  };

  return (
    <header className="h-14 bg-white border-b border-slate-200 px-3 sm:px-4 flex items-center justify-between gap-2 shrink-0 z-30 select-none relative">
      {/* Levá část: Brand Logo (nebo vlastní logo firmy) a purple app/table badge */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
        {/* Hamburger – pouze na mobilu */}
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Otevřít navigaci"
          className="md:hidden p-2 -ml-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors shrink-0 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Brand Logo Foxly nebo Vlastní logo firmy */}
        <Link
          href={`/${workspace.slug}`}
          prefetch={false}
          className="flex items-center gap-2 font-black text-xl tracking-tighter text-slate-900 group shrink-0 min-w-0"
        >
          {workspace.logoUrl ? (
            <img
              src={workspace.logoUrl}
              alt={workspace.name}
              className="h-8 max-w-[96px] sm:max-w-[160px] object-contain"
            />
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-1 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
                <FoxIcon className="w-5 h-5" />
              </div>
              <span className="hidden sm:inline truncate max-w-[200px]">{workspace.name || "Foxly"}</span>
              <span className="hidden sm:block w-1.5 h-1.5 rounded-full bg-orange-500 mb-2 ml-0.5 shrink-0" />
            </div>
          )}
        </Link>

        {/* Purple terminal App & Table Breadcrumb pill s vyšším paddingem (požadavek uživatele) */}
        {currentApp && (
          <div className="relative ml-0 sm:ml-2 min-w-0">
            <button
              type="button"
              onClick={() => setIsAppSwitcherOpen(!isAppSwitcherOpen)}
              className="flex items-center gap-1.5 sm:gap-2 max-w-full bg-[#8b31d0] hover:bg-[#7a28b9] text-white px-2.5 sm:px-3.5 py-2 rounded-lg text-xs font-bold shadow-xs transition-all cursor-pointer hover:shadow-md"
              title="Klikněte pro přepnutí aplikace"
            >
              <Terminal className="hidden sm:block w-4 h-4 text-white/90 stroke-[2.5] shrink-0" />
              <span className="font-bold tracking-tight truncate max-w-[84px] sm:max-w-[180px]">{currentApp.name}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-white/80 transition-transform shrink-0 ${
                  isAppSwitcherOpen ? "rotate-180" : ""
                }`}
              />
              {currentTable && (
                <>
                  <span className="hidden md:inline text-white/30 font-light mx-0.5">|</span>
                  <span className="hidden md:inline text-white/95 font-medium truncate max-w-[180px]">{currentTable.name}</span>
                </>
              )}
            </button>

            {/* Dropdown vysouvací nabídka se všemi aplikacemi v hlavičce */}
            {isAppSwitcherOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsAppSwitcherOpen(false)}
                />
                <div className="fixed inset-x-2 top-16 w-auto sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:mt-1.5 sm:w-72 bg-white rounded-xl shadow-2xl border border-slate-200 py-1.5 z-50 overflow-hidden animate-in fade-in zoom-in-95">
                  <div className="px-3 py-1.5 border-b border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Přepnout aplikaci ({workspace.apps.length})
                    </span>
                  </div>

                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                    {workspace.apps.map((app) => {
                      const isSelected = app.id === currentApp.id;

                      return (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => handleSwitchApp(app)}
                          className={`w-full flex items-center justify-between px-3 py-2.5 text-xs transition-colors text-left cursor-pointer ${
                            isSelected
                              ? "bg-purple-50 text-purple-900 font-bold"
                              : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 truncate">
                            <div
                              className="w-5 h-5 rounded-md flex items-center justify-center text-white shrink-0 text-[10px] font-bold shadow-2xs"
                              style={{ backgroundColor: app.color || "#8b31d0" }}
                            >
                              <Layers className="w-3 h-3" />
                            </div>
                            <div className="truncate">
                              <div className="truncate font-medium">{app.name}</div>
                              <div className="text-[10px] text-slate-400">
                                {app.tables.length === 1
                                  ? "1 tabulka"
                                  : `${app.tables.length} tabulek`}
                              </div>
                            </div>
                          </div>
                          {isSelected && (
                            <Check className="w-4 h-4 text-purple-600 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Všechny aplikace přehled */}
                  <div className="p-1.5 border-t border-slate-100 bg-slate-50">
                    <Link
                      href={`/${workspace.slug}`}
                      prefetch={false}
                      onClick={() => setIsAppSwitcherOpen(false)}
                      className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 text-slate-600 hover:text-slate-900 text-[11px] font-semibold transition-colors"
                    >
                      <Layers className="w-3 h-3" /> Zobrazit všechny aplikace na ploše
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <div ref={searchRef} className="absolute top-[calc(100%+8px)] left-2 right-2 w-auto sm:top-auto sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-[min(38vw,460px)] sm:min-w-[180px] z-50">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={searchQuery}
            onChange={(event) => { setSearchQuery(event.target.value); setSearchOpen(true); }}
            onFocus={() => setSearchOpen(true)}
            onKeyDown={(event) => { if (event.key === "Escape") setSearchOpen(false); }}
            placeholder="Hledat tabulky, dashboardy, záznamy…"
            aria-label="Hledat tabulky, dashboardy a záznamy"
            className="w-full h-9 rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
          />
        </div>
        {searchOpen && searchQuery.trim() && (() => {
          const query = searchQuery.trim().toLocaleLowerCase("cs");
          const tables = workspace.apps.flatMap((app) => app.tables.filter((table) => table.name.toLocaleLowerCase("cs").includes(query)).map((table) => ({ ...table, app, kind: "table" as const })));
          const dashboards = workspace.apps.flatMap((app) => app.dashboards.filter((dashboard) => dashboard.name.toLocaleLowerCase("cs").includes(query)).map((dashboard) => ({ ...dashboard, app, kind: "dashboard" as const })));
          return <div className="absolute top-full mt-2 left-0 right-0 max-h-[min(70vh,520px)] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            {tables.length + dashboards.length > 0 && <div className="p-2 border-b border-slate-100">
              <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Tabulky a dashboardy</div>
              {[...tables, ...dashboards].slice(0, 8).map((item) => <button key={`${item.kind}-${item.id}`} onClick={() => { setSearchOpen(false); router.push(item.kind === "table" ? `/${workspace.slug}/${item.app.id}/${item.id}` : `/${workspace.slug}/${item.app.id}/dashboard/${item.id}`); }} className="w-full flex items-center gap-2 rounded-lg px-2 py-2 text-left text-xs hover:bg-slate-50">
                {item.kind === "table" ? <Table2 className="w-4 h-4 text-blue-500" /> : <LayoutDashboard className="w-4 h-4 text-emerald-500" />}
                <span className="min-w-0 flex-1 truncate font-medium text-slate-800">{item.name}</span><span className="truncate text-[10px] text-slate-400">{item.app.name}</span>
              </button>)}
            </div>}
            {openTable && <div className="p-2">
              <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Záznamy v {openTable.name}</div>
              {searchLoading ? <div className="flex items-center gap-2 px-2 py-3 text-xs text-slate-400"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Hledám záznamy…</div> : recordResults.length ? recordResults.map((record) => <button key={record.id} onClick={() => { setSearchOpen(false); router.push(`/${workspace.slug}/${currentApp!.id}/${openTable.id}/record/${record.id}`); }} className="w-full truncate rounded-lg px-2 py-2 text-left text-xs text-slate-700 hover:bg-slate-50">{record.label}</button>) : <div className="px-2 py-2 text-xs text-slate-400">Žádné odpovídající záznamy</div>}
            </div>}
            {!tables.length && !dashboards.length && !openTable && !searchLoading && <div className="p-4 text-center text-xs text-slate-400">Nic nenalezeno</div>}
          </div>;
        })()}
      </div>

      {/* Pravá část: + Pozvat, Centrum nápovědy, zvonek, avatar, 9-dots */}
      <div className="flex items-center gap-1.5 sm:gap-3 text-xs shrink-0">
        <Link
          href={`/${workspace.slug}/users`}
          prefetch={false}
          className="flex items-center gap-1 text-slate-700 hover:text-blue-600 font-semibold px-1.5 sm:px-2 py-1 rounded hover:bg-slate-50 transition-colors"
        >
          <span className="text-blue-600 font-bold text-sm">+</span>
          <span className="hidden sm:inline">Pozvat</span>
        </Link>

        {/* Centrum nápovědy tlačítko */}
        <button
          type="button"
          onClick={() => setIsHelpModalOpen(true)}
          className="text-slate-600 hover:text-slate-900 font-medium hidden sm:inline-block cursor-pointer"
        >
          Centrum nápovědy
        </button>

        {/* Notifikace Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            title="Notifikace a systémové události"
            className="relative p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white" />
          </button>

          {isNotificationsOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setIsNotificationsOpen(false)}
              />
              <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-xl shadow-2xl border border-slate-200 p-3 z-50 text-xs">
                <div className="font-bold text-slate-800 pb-2 border-b border-slate-100 flex items-center justify-between">
                  <span>Systémové notifikace</span>
                  <span className="text-[10px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded font-bold">
                    Vše v pořádku
                  </span>
                </div>
                <div className="py-3 text-slate-500 text-center text-[11px] leading-relaxed">
                  Žádné nevyřízené upozornění. Všechny datové procesy, importy i výpočty proběhly úspěšně.
                </div>
              </div>
            </>
          )}
        </div>

        {/* User avatar & Rozbalovací menu s profilem a odhlášením */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
            title={`${userName} (${user.email}) - Klikněte pro profil a odhlášení`}
            className="w-8 h-8 rounded-full overflow-hidden flex items-center justify-center ring-2 ring-slate-200 hover:ring-blue-500 shadow-xs cursor-pointer transition-all bg-white"
          >
            {userAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={userAvatar}
                alt={userName}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-tr from-slate-800 to-slate-700 hover:from-slate-700 hover:to-slate-600 text-white flex items-center justify-center font-bold text-xs">
                <User className="w-4 h-4 text-slate-200" />
              </div>
            )}
          </button>

          {/* User Menu Dropdown */}
          {isUserMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setIsUserMenuOpen(false)}
              />
              <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-xl shadow-2xl border border-slate-200 py-2 z-50 text-xs animate-in fade-in zoom-in-95">
                {/* Informace o uživateli */}
                <div className="px-4 py-2 border-b border-slate-100">
                  <div className="font-bold text-slate-900 truncate">{userName}</div>
                  <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                  <div className="mt-1.5">
                    <span className="inline-block px-1.5 py-0.5 text-[9px] font-bold text-blue-700 bg-blue-50 border border-blue-200 rounded">
                      {userRole === "SUPERADMIN"
                        ? "Systémový administrátor"
                        : userRole === "ADMIN" || userRole === "OWNER"
                        ? "Administrátor firmy"
                        : "Člen týmu"}
                    </span>
                  </div>
                </div>

                {/* Položky menu */}
                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      setIsProfileModalOpen(true);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-blue-700 font-semibold bg-blue-50/70 hover:bg-blue-100 transition-colors text-left cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5 text-blue-600" />
                    <span>Můj profil a heslo</span>
                  </button>

                  <Link
                    href={`/${workspace.slug}/settings`}
                    prefetch={false}
                    onClick={() => setIsUserMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-slate-700 hover:bg-slate-50 hover:text-blue-600 transition-colors"
                  >
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    <span>Nastavení firmy a logo</span>
                  </Link>

                  <Link
                    href={`/${workspace.slug}/settings`}
                    prefetch={false}
                    onClick={() => setIsUserMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-slate-700 hover:bg-slate-50 hover:text-blue-600 transition-colors"
                  >
                    <Puzzle className="w-3.5 h-3.5 text-slate-400" />
                    <span>Pluginy a rozšíření</span>
                  </Link>

                  <Link
                    href={`/${workspace.slug}/users`}
                    prefetch={false}
                    onClick={() => setIsUserMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-slate-700 hover:bg-slate-50 hover:text-blue-600 transition-colors"
                  >
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>Zaměstnanci a oprávnění</span>
                  </Link>

                  <Link
                    href={`/${workspace.slug}`}
                    prefetch={false}
                    onClick={() => setIsUserMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-slate-700 hover:bg-slate-50 hover:text-blue-600 transition-colors"
                  >
                    <Layers className="w-3.5 h-3.5 text-slate-400" />
                    <span>Plocha všech aplikací</span>
                  </Link>
                </div>

                {/* Tlačítko Odhlásit se */}
                <div className="pt-1 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 font-semibold transition-colors text-left cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Odhlásit se</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* MODÁL: CENTRUM NÁPOVĚDY A PRŮVODCE SYSTÉMEM */}
      <HelpCenterModal
        isOpen={isHelpModalOpen}
        onClose={() => setIsHelpModalOpen(false)}
        workspaceSlug={workspace.slug}
      />

      {/* MODÁL: MŮJ PROFIL & ZMĚNA HESLA */}
      {isProfileModalOpen && (
        <UserProfileModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          currentUser={{
            name: userName,
            email: user.email,
            avatarUrl: userAvatar,
          }}
          userRole={userRole}
          onProfileUpdated={(updated) => {
            setUserName(updated.name);
            setUserAvatar(updated.avatarUrl || "");
          }}
        />
      )}
    </header>
  );
}
