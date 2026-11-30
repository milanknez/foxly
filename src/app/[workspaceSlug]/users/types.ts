import { ShieldCheck, Edit3, Lock, Eye, ShieldAlert } from "lucide-react";

export interface UserInfo {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  isSystemAdmin?: boolean;
}

export type PermissionLevel = "FULL_ACCESS" | "READ_WRITE" | "OWN_RECORDS" | "READ_ONLY" | "NO_ACCESS";

export interface TablePerm {
  id?: string;
  tableId: string;
  permissionLevel: PermissionLevel;
}

export interface Member {
  id: string;
  userId: string;
  role: string;
  jobTitle: string | null;
  allowedAppIds: string[];
  createdAt: string;
  user: UserInfo;
  tablePermissions: TablePerm[];
}

export interface TableMeta {
  id: string;
  name: string;
  singularName: string;
  icon: string;
  appId: string;
}

export interface AppMeta {
  id: string;
  name: string;
  color: string;
  icon: string;
  tables: TableMeta[];
}

export const PERMISSION_LEVELS = [
  {
    key: "FULL_ACCESS" as const,
    label: "Plný přístup",
    description: "Čtení, vytváření, úpravy a mazání záznamů",
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
    badge: "bg-emerald-600 text-white",
    icon: ShieldCheck,
  },
  {
    key: "READ_WRITE" as const,
    label: "Čtení a zápis",
    description: "Čtení, zakládání a editace záznamů (bez mazání)",
    color: "bg-blue-50 text-blue-700 border-blue-200",
    badge: "bg-blue-600 text-white",
    icon: Edit3,
  },
  {
    key: "OWN_RECORDS" as const,
    label: "Pouze vlastní záznamy",
    description: "Vidí a upravuje pouze záznamy, které sám vytvořil",
    color: "bg-amber-50 text-amber-700 border-amber-200",
    badge: "bg-amber-500 text-white",
    icon: Lock,
  },
  {
    key: "READ_ONLY" as const,
    label: "Pouze čtení",
    description: "Pouze prohlížení dat bez možnosti změn",
    color: "bg-slate-50 text-slate-700 border-slate-200",
    badge: "bg-slate-500 text-white",
    icon: Eye,
  },
  {
    key: "NO_ACCESS" as const,
    label: "Bez přístupu",
    description: "Tabulka je zcela skrytá a nepřístupná",
    color: "bg-rose-50 text-rose-700 border-rose-200",
    badge: "bg-rose-600 text-white",
    icon: ShieldAlert,
  },
] as const;
