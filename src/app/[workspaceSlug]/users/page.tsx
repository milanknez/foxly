"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { useDialog } from "@/components/ui/dialog-provider";
import {
  Users,
  UserPlus,
  Shield,
  Briefcase,
  Mail,
  Check,
  Loader2,
  Search,
  Sliders,
  CheckCircle2,
  AlertCircle,
  Edit3,
  Trash2,
  Database,
  Folder,
  ShieldCheck,
} from "lucide-react";
import { Member, AppMeta, PermissionLevel } from "./types";
import { UserPermissionsModal } from "./components/user-permissions-modal";
import { EditUserModal } from "./components/edit-user-modal";
import { AddUserModal } from "./components/add-user-modal";

export default function WorkspaceUsersPage() {
  const params = useParams();
  const workspaceSlug = params.workspaceSlug as string;
  const { confirm } = useDialog();

  const [members, setMembers] = useState<Member[]>([]);
  const [apps, setApps] = useState<AppMeta[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [currentUserRole, setCurrentUserRole] = useState<string>("MEMBER");
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Modální okna
  const [showAddModal, setShowAddModal] = useState(false);
  const [editMember, setEditMember] = useState<Member | null>(null);
  const [permMember, setPermMember] = useState<Member | null>(null);

  // Zprávy
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchUsersAndApps = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/workspaces/${workspaceSlug}/users`);
      if (res.ok) {
        const data = await res.json();
        setMembers(data.members || []);
        setApps(data.apps || []);
        if (data.currentUserId) setCurrentUserId(data.currentUserId);
        if (data.currentUserRole) setCurrentUserRole(data.currentUserRole);
      }
    } catch (err) {
      console.error("Failed to load workspace users & apps:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsersAndApps();
  }, [workspaceSlug]);

  const showNotification = (msg: string, isError = false) => {
    if (isError) {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(null), 4000);
    } else {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(null), 4000);
    }
  };

  // 1. Vytvoření nového zaměstnance
  const handleCreateMember = async (payload: {
    name: string;
    email: string;
    password: string;
    role: string;
    jobTitle: string;
  }) => {
    try {
      const res = await fetch(`/api/workspaces/${workspaceSlug}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Chyba při zakládání zaměstnance");
      }

      showNotification(`Zaměstnanec ${payload.name} byl úspěšně vytvořen!`);
      setShowAddModal(false);
      fetchUsersAndApps();
    } catch (err: unknown) {
      showNotification(err instanceof Error ? err.message : "Chyba", true);
      throw err;
    }
  };

  // 2. Úprava profilu a hesla
  const handleUpdateMember = async (payload: {
    name: string;
    jobTitle: string;
    role: string;
    password?: string;
  }) => {
    if (!editMember) return;

    try {
      const res = await fetch(`/api/workspaces/${workspaceSlug}/users/${editMember.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Chyba při aktualizaci zaměstnance");
      }

      showNotification(`Profil zaměstnance ${payload.name} byl aktualizován.`);
      setEditMember(null);
      fetchUsersAndApps();
    } catch (err: unknown) {
      showNotification(err instanceof Error ? err.message : "Chyba", true);
      throw err;
    }
  };

  // 3. Uložení oprávnění zaměstnance
  const handleSavePermissions = async (payload: {
    role: string;
    allowedAppIds: string[];
    tablePermissions: Array<{ tableId: string; permissionLevel: PermissionLevel }>;
  }) => {
    if (!permMember) return;

    try {
      const res = await fetch(`/api/workspaces/${workspaceSlug}/users/${permMember.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Chyba při ukládání oprávnění");
      }

      showNotification(`Oprávnění pro ${permMember.user.name} byla úspěšně uložena!`);
      setPermMember(null);
      fetchUsersAndApps();
    } catch (err: unknown) {
      showNotification(err instanceof Error ? err.message : "Chyba", true);
      throw err;
    }
  };

  // 4. Odebrání zaměstnance z firmy
  const handleDeleteMember = async (m: Member) => {
    const isConfirmed = await confirm({
      title: `Odebrat zaměstnance?`,
      message: `Opravdu chcete odebrat zaměstnance ${m.user.name} (${m.user.email}) z firmy? Ztratí přístup ke všem aplikacím a datům firmy.`,
      confirmText: "Odebrat zaměstnance",
      variant: "danger",
    });
    if (!isConfirmed) return;

    try {
      const res = await fetch(`/api/workspaces/${workspaceSlug}/users/${m.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Chyba při odebírání zaměstnance");
      }

      showNotification(`Zaměstnanec ${m.user.name} byl odebrán z firmy.`);
      fetchUsersAndApps();
    } catch (err: unknown) {
      showNotification(err instanceof Error ? err.message : "Chyba", true);
    }
  };

  const filteredMembers = members.filter((m) => {
    const query = searchQuery.toLowerCase();
    return (
      m.user.name.toLowerCase().includes(query) ||
      m.user.email.toLowerCase().includes(query) ||
      (m.jobTitle && m.jobTitle.toLowerCase().includes(query)) ||
      m.role.toLowerCase().includes(query)
    );
  });

  const isCurrentUserAdmin =
    currentUserRole === "SUPERADMIN" || currentUserRole === "OWNER" || currentUserRole === "ADMIN";

  return (
    <div className="p-8 max-w-6xl mx-auto w-full space-y-6">
      {/* 1. HLAVIČKA A AKCE */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold shadow-xs">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Správa Zaměstnanců a Práv
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Konfigurujte firemní role, přístup k aplikacím a granulární oprávnění pro jednotlivé tabulky per uživatel.
              </p>
            </div>
          </div>
        </div>

        {isCurrentUserAdmin && (
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center gap-2 cursor-pointer hover:shadow-md active:scale-95"
          >
            <UserPlus className="w-4 h-4 stroke-[2.5]" /> Přidat nového zaměstnance
          </button>
        )}
      </div>

      {/* NOTIFIKACE */}
      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2.5 shadow-xs animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2.5 shadow-xs animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span className="font-semibold">{errorMsg}</span>
        </div>
      )}

      {/* 2. STATISTICKÉ KARTY */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-black text-slate-900">{members.length}</div>
            <div className="text-[11px] font-medium text-slate-500">Aktivních zaměstnanců</div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-black text-slate-900">
              {members.filter((m) => m.role === "OWNER" || m.role === "ADMIN").length}
            </div>
            <div className="text-[11px] font-medium text-slate-500">Správců & Vlastníků</div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Folder className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-black text-slate-900">{apps.length}</div>
            <div className="text-[11px] font-medium text-slate-500">Firemních aplikací</div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-black text-slate-900">
              {apps.reduce((sum, a) => sum + a.tables.length, 0)}
            </div>
            <div className="text-[11px] font-medium text-slate-500">Celkem tabulek s právy</div>
          </div>
        </div>
      </div>

      {/* 3. VYHLEDÁVÁNÍ */}
      <div className="flex items-center justify-between gap-4 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Hledat zaměstnance podle jména, e-mailu nebo pozice..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-all"
          />
        </div>
        <div className="text-xs text-slate-500 font-medium">
          Zobrazeno {filteredMembers.length} z {members.length}
        </div>
      </div>

      {/* 4. TABULKA ZAMĚSTNANCŮ */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
              <th className="py-3 px-4">Zaměstnanec</th>
              <th className="py-3 px-4">Pracovní pozice</th>
              <th className="py-3 px-4">Role v systému</th>
              <th className="py-3 px-4">Přístup k aplikacím</th>
              <th className="py-3 px-4">Práva na tabulky</th>
              <th className="py-3 px-4 text-right">Akce & Nastavení</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-400">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-purple-600" />
                  Načítání seznamu zaměstnanců a firemních oprávnění...
                </td>
              </tr>
            ) : filteredMembers.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-400">
                  Žádný zaměstnanec neodpovídá vyhledávání.
                </td>
              </tr>
            ) : (
              filteredMembers.map((m) => {
                const isRestrictedApps = Array.isArray(m.allowedAppIds) && m.allowedAppIds.length > 0;
                const customTablePermsCount = m.tablePermissions?.length || 0;

                return (
                  <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Jméno a email */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-500 text-white font-bold flex items-center justify-center text-xs shadow-xs shrink-0">
                          {m.user.name.substring(0, 1).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 flex items-center gap-1.5">
                            {m.user.name}
                            {m.userId === currentUserId && (
                              <span className="text-[10px] px-1.5 py-0.2 bg-blue-100 text-blue-800 rounded font-normal">
                                Vy
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                            <Mail className="w-3 h-3" /> {m.user.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Pracovní pozice */}
                    <td className="py-3 px-4 text-slate-700">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {m.jobTitle || "Bez pozice"}
                      </span>
                    </td>

                    {/* Role v systému */}
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                          m.role === "OWNER"
                            ? "bg-amber-100 text-amber-900 border border-amber-200"
                            : m.role === "ADMIN"
                            ? "bg-purple-100 text-purple-900 border border-purple-200"
                            : m.role === "VIEWER"
                            ? "bg-slate-100 text-slate-700 border border-slate-200"
                            : "bg-blue-100 text-blue-900 border border-blue-200"
                        }`}
                      >
                        {m.role === "OWNER"
                          ? "Vlastník (Owner)"
                          : m.role === "ADMIN"
                          ? "Správce (Admin)"
                          : m.role === "VIEWER"
                          ? "Čtenář (Viewer)"
                          : "Zaměstnanec (Member)"}
                      </span>
                    </td>

                    {/* Přístup k aplikacím */}
                    <td className="py-3 px-4">
                      {m.role === "OWNER" || m.role === "ADMIN" ? (
                        <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5]" /> Všechny aplikace (Plná práva)
                        </span>
                      ) : isRestrictedApps ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                          <Sliders className="w-3 h-3 text-amber-600" />
                          {m.allowedAppIds.length} z {apps.length} aplikací
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-slate-100 text-slate-700 font-medium">
                          Všechny aplikace ({apps.length})
                        </span>
                      )}
                    </td>

                    {/* Práva na tabulky */}
                    <td className="py-3 px-4">
                      {m.role === "OWNER" || m.role === "ADMIN" ? (
                        <span className="text-[11px] text-emerald-700 font-bold">
                          Neomezený přístup
                        </span>
                      ) : customTablePermsCount > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-purple-50 text-purple-800 border border-purple-200 font-semibold">
                          <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
                          {customTablePermsCount} vlastních pravidel
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-500 font-medium">
                          Výchozí ({m.role === "VIEWER" ? "Pouze čtení" : "Plný přístup"})
                        </span>
                      )}
                    </td>

                    {/* Akce */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPermMember(m)}
                          disabled={!isCurrentUserAdmin}
                          title="Detailní matice oprávnění pro aplikace a tabulky"
                          className="px-2.5 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Shield className="w-3.5 h-3.5" />
                          <span>Oprávnění</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditMember(m)}
                          disabled={!isCurrentUserAdmin}
                          title="Upravit profil, jméno nebo vygenerovat heslo"
                          className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        {isCurrentUserAdmin && m.userId !== currentUserId && m.role !== "OWNER" && (
                          <button
                            type="button"
                            onClick={() => handleDeleteMember(m)}
                            title="Odebrat zaměstnance z firmy"
                            className="p-1.5 hover:bg-rose-50 text-rose-600 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* MODÁLY */}
      {permMember && (
        <UserPermissionsModal
          member={permMember}
          apps={apps}
          onClose={() => setPermMember(null)}
          onSave={handleSavePermissions}
        />
      )}

      {editMember && (
        <EditUserModal
          member={editMember}
          onClose={() => setEditMember(null)}
          onSave={handleUpdateMember}
        />
      )}

      {showAddModal && (
        <AddUserModal
          onClose={() => setShowAddModal(false)}
          onSave={handleCreateMember}
        />
      )}
    </div>
  );
}
