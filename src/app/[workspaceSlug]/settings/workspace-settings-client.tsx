"use client";

import { CompanyTab } from "./tabs/company-tab";
import { PluginsTab } from "./tabs/plugins-tab";
import { BackupTab } from "./tabs/backup-tab";
import { ProfileTab } from "./tabs/profile-tab";
import { SmtpTab } from "./tabs/smtp-tab";
import { ApiKeysTab } from "./tabs/api-keys-tab";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Puzzle,
  Download,
  Save,
  Check,
  Loader2,
  ArrowLeft,
  Globe,
  Mail,
  Zap,
  Code,
  Sparkles,
  FileArchive,
  CheckCircle2,
  User,
  Key,
  HardDrive,
} from "lucide-react";
import { useDialog } from "@/components/ui/dialog-provider";
import type { WorkspaceStorageStats } from "@/lib/storage";

interface WorkspaceData {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  primaryColor?: string | null;
  companyDetails?: Record<string, any>;
  plugins?: string[];
  apps: {
    id: string;
    name: string;
    tables: {
      id: string;
      name: string;
      _count: { records: number; columns: number };
    }[];
  }[];
}

const AVAILABLE_PLUGINS = [
  {
    id: "backup_zip",
    name: "Kompletní zálohování (ZIP)",
    desc: "Umožňuje jedním kliknutím exportovat kompletní data všech aplikací a tabulek do komprimovaného ZIP archivu (obsahuje Excel .xlsx a JSON).",
    icon: FileArchive,
    category: "Data & Bezpečnost",
    color: "#2563eb",
  },
  {
    id: "custom_scripting",
    name: "Vlastní skriptování (JS Engine)",
    desc: "Aktivuje možnost psát a spouštět vlastní JavaScript kód pro pokročilé výpočty, validační pravidla a podmíněnou logiku u tabulek.",
    icon: Code,
    category: "Vývoj & Automatizace",
    color: "#7c3aed",
  },
  {
    id: "custom_buttons",
    name: "Vlastní akční tlačítka v tabulkách",
    desc: "Umožňuje přidávat vlastní barevná tlačítka do nástrojové lišty nad tabulkou, která na kliknutí spouští workflow nebo skripty.",
    icon: Zap,
    category: "Workflow",
    color: "#d97706",
  },
  {
    id: "ai_ocr",
    name: "AI OCR Vytěžování faktur",
    desc: "Automatické rozpoznávání textu a údajů z přijatých faktur (PDF, JPG, PNG) a okamžité naplnění do sloupců tabulky.",
    icon: Sparkles,
    category: "Umělá inteligence",
    color: "#059669",
  },
  {
    id: "webhooks_api",
    name: "Webhooky & REST API Integrace",
    desc: "Odesílání webhook notifikací do Make, Zapier, Slack nebo vlastního API při vytvoření, změně či smazání záznamu.",
    icon: Globe,
    category: "Integrace",
    color: "#0891b2",
  },
  {
    id: "audit_log",
    name: "Auditní stopa a historie změn",
    desc: "Podrobné zaznamenávání každé úpravy buňky, autora změn a časového razítka s možností zobrazení v detailu záznamu.",
    icon: CheckCircle2,
    category: "Data & Bezpečnost",
    color: "#475569",
  },
  {
    id: "email_queue",
    name: "Fronta e-mailů & Anti-Spam ochrana",
    desc: "Postupné odesílání e-mailů s nastavitelnou prodlevou (např. 1, 3 nebo 5 minut) pro ochranu před spam filtry a blokací SMTP serveru. Zpřístupní sekci Fronta e-mailů v bočním panelu.",
    icon: Mail,
    category: "Workflow & E-mail",
    color: "#0284c7",
  },
];



export default function WorkspaceSettingsClient({
  workspace,
  userRole,
  currentUser,
  storageUsage,
}: {
  workspace: WorkspaceData;
  userRole: string;
  currentUser?: {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string | null;
  } | null;
  storageUsage?: WorkspaceStorageStats | null;
}) {
  const router = useRouter();
  const { alert, confirm } = useDialog();
  const [activeTab, setActiveTab] = useState<"company" | "plugins" | "backup" | "profile" | "smtp" | "api">("company");
  const [storage, setStorage] = useState<WorkspaceStorageStats | null>(storageUsage || null);

  // API & AI Integrace
  const [apiKeys, setApiKeys] = useState<Array<{
    id: string;
    name: string;
    maskedKey?: string;
    keyPrefix?: string;
    permissions?: string[];
    expiresAt: string | null;
    createdAt: string;
    lastUsedAt?: string | null;
  }>>([]);
  const [isLoadingApiKeys, setIsLoadingApiKeys] = useState(false);
  const [isCreatingKey, setIsCreatingKey] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyExpiration, setNewKeyExpiration] = useState<"never" | "30" | "90" | "365">("never");
  const [newlyCreatedToken, setNewlyCreatedToken] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);

  // Načtení API klíčů
  const fetchApiKeys = async () => {
    setIsLoadingApiKeys(true);
    try {
      const res = await fetch(`/api/workspaces/${workspace.slug}/api-keys`);
      if (res.ok) {
        const data = await res.json();
        setApiKeys(data.apiKeys || []);
      }
    } catch (err) {
      console.error("Chyba při načítání API klíčů:", err);
    } finally {
      setIsLoadingApiKeys(false);
    }
  };

  React.useEffect(() => {
    if (activeTab === "api") {
      fetchApiKeys();
    }
  }, [activeTab]);

  const handleCreateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;

    try {
      const res = await fetch(`/api/workspaces/${workspace.slug}/api-keys`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newKeyName.trim(),
          expiresInDays: newKeyExpiration === "never" ? null : parseInt(newKeyExpiration, 10),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        await alert(data.error || "Nepodařilo se vytvořit API klíč");
        return;
      }

      const generatedToken = data.token || data.rawKey;
      setNewlyCreatedToken(generatedToken);
      if (data.apiKey) {
        setApiKeys((prev) => [data.apiKey, ...prev.filter((k) => k.id !== data.apiKey.id)]);
      }
      setNewKeyName("");
      setIsCreatingKey(false);
      fetchApiKeys();
    } catch (err) {
      console.error("Chyba při vytváření API klíče:", err);
      await alert("Nastala chyba při vytváření API klíče.");
    }
  };

  const handleRevokeApiKey = async (keyId: string, keyName: string) => {
    const isConfirmed = await confirm(`Opravdu chcete odvolat API klíč "${keyName}"? Externí aplikace a AI agenti používající tento klíč okamžitě ztratí přístup.`);
    if (!isConfirmed) return;

    try {
      const res = await fetch(`/api/workspaces/${workspace.slug}/api-keys/${keyId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setApiKeys((prev) => prev.filter((k) => k.id !== keyId));
        await alert("API klíč byl úspěšně odvolán.");
      } else {
        const data = await res.json();
        await alert(data.error || "Nepodařilo se odvolat API klíč.");
      }
    } catch (err) {
      console.error("Chyba při odvolávání API klíče:", err);
      await alert("Nastala chyba při komunikaci se serverem.");
    }
  };

  // Firemní údaje
  const [companyName, setCompanyName] = useState(workspace.name || "");
  const [logoUrl, setLogoUrl] = useState(workspace.logoUrl || "");
  const [primaryColor, setPrimaryColor] = useState(workspace.primaryColor || "#3b82f6");

  const initialDetails = (workspace.companyDetails || {}) as Record<string, string>;
  const [ico, setIco] = useState(initialDetails.ico || "");
  const [dic, setDic] = useState(initialDetails.dic || "");
  const [street, setStreet] = useState(initialDetails.street || "");
  const [city, setCity] = useState(initialDetails.city || "");
  const [zipCode, setZipCode] = useState(initialDetails.zipCode || "");
  const [email, setEmail] = useState(initialDetails.email || "");
  const [phone, setPhone] = useState(initialDetails.phone || "");
  const [web, setWeb] = useState(initialDetails.web || "");

  // SMTP Nastavení pro automatizace
  const initialSmtp = (initialDetails.smtp || {}) as Record<string, any>;
  const [smtpHost, setSmtpHost] = useState<string>(initialSmtp.host || "");
  const [smtpPort, setSmtpPort] = useState<string | number>(initialSmtp.port || 587);
  const [smtpSecure, setSmtpSecure] = useState<boolean>(initialSmtp.secure || false);
  const [smtpUser, setSmtpUser] = useState<string>(initialSmtp.user || "");
  const [smtpPass, setSmtpPass] = useState<string>(initialSmtp.pass || "");
  const [smtpFromEmail, setSmtpFromEmail] = useState<string>(initialSmtp.fromEmail || "");
  const [smtpFromName, setSmtpFromName] = useState<string>(initialSmtp.fromName || "");
  const [testEmailRecipient, setTestEmailRecipient] = useState<string>("");
  const [testingSmtp, setTestingSmtp] = useState<boolean>(false);

  // Můj profil & Zabezpečení
  const [profileName, setProfileName] = useState(currentUser?.name || "");
  const [profileAvatar, setProfileAvatar] = useState(currentUser?.avatarUrl || "");
  const [avatarCategory, setAvatarCategory] = useState<string>("all");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Aktivní pluginy
  const [enabledPlugins, setEnabledPlugins] = useState<string[]>(
    Array.isArray(workspace.plugins) ? workspace.plugins : ["backup_zip", "custom_scripting", "custom_buttons", "ai_ocr"]
  );

  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [downloadingBackup, setDownloadingBackup] = useState(false);

  // Nahrání souboru loga jako Base64 Data URL
  const handleLogoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        await alert("Obrázek loga by měl mít méně než 2 MB.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setLogoUrl(String(reader.result));
      };
      reader.readAsDataURL(file);
    }
  };

  // Nahrání vlastního avataru jako Base64 Data URL
  const handleAvatarFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        await alert("Obrázek avataru by měl mít méně než 2 MB.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setProfileAvatar(String(reader.result));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileSuccess(false);
    setProfileError(null);

    if (newPassword) {
      if (newPassword.length < 6) {
        setProfileError("Nové heslo musí mít alespoň 6 znaků.");
        setProfileSaving(false);
        return;
      }
      if (newPassword !== confirmPassword) {
        setProfileError("Nové heslo a potvrzení hesla se neshodují.");
        setProfileSaving(false);
        return;
      }
      if (!currentPassword) {
        setProfileError("Zadejte Vaše stávající heslo.");
        setProfileSaving(false);
        return;
      }
    }

    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profileName,
          avatarUrl: profileAvatar,
          currentPassword: currentPassword || undefined,
          newPassword: newPassword || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Uložení profilu selhalo");

      setProfileSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      router.refresh();
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err: any) {
      setProfileError(err.message || "Nastala chyba při ukládání");
    } finally {
      setProfileSaving(false);
    }
  };

  const handleTogglePlugin = (pluginId: string) => {
    if (enabledPlugins.includes(pluginId)) {
      setEnabledPlugins(enabledPlugins.filter((id) => id !== pluginId));
    } else {
      setEnabledPlugins([...enabledPlugins, pluginId]);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);

    try {
      const res = await fetch(`/api/workspaces/${workspace.slug}/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: companyName,
          logoUrl,
          primaryColor,
          companyDetails: {
            ico,
            dic,
            street,
            city,
            zipCode,
            email,
            phone,
            web,
            smtp: {
              host: smtpHost,
              port: Number(smtpPort) || 587,
              secure: smtpSecure,
              user: smtpUser,
              pass: smtpPass,
              fromEmail: smtpFromEmail,
              fromName: smtpFromName,
            },
          },
          plugins: enabledPlugins,
        }),
      });

      if (res.ok) {
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 3000);
        router.refresh();
      } else {
        await alert("Nepodařilo se uložit nastavení.");
      }
    } catch (e) {
      console.error(e);
      await alert("Chyba při komunikaci se serverem.");
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadBackup = () => {
    setDownloadingBackup(true);
    window.location.href = `/api/workspaces/${workspace.slug}/backup`;
    setTimeout(() => setDownloadingBackup(false), 2000);
  };

  const handleTestSmtp = async () => {
    if (!testEmailRecipient || !testEmailRecipient.includes("@")) {
      await alert("Zadejte platnou e-mailovou adresu příjemce testu.");
      return;
    }
    if (!smtpHost) {
      await alert("Vyplňte SMTP Host serveru.");
      return;
    }

    setTestingSmtp(true);
    try {
      const res = await fetch(`/api/workspaces/${workspace.slug}/settings/test-smtp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          testEmail: testEmailRecipient,
          smtpConfig: {
            host: smtpHost,
            port: Number(smtpPort) || 587,
            secure: smtpSecure,
            user: smtpUser,
            pass: smtpPass,
            fromEmail: smtpFromEmail,
            fromName: smtpFromName,
          },
        }),
      });

      const data = await res.json();
      if (res.ok) {
        await alert(data.message || "Testovací e-mail byl úspěšně odeslán!");
      } else {
        await alert(data.error || "Chyba při odesílání testovacího e-mailu.");
      }
    } catch (e) {
      console.error(e);
      await alert("Nastala chyba při volání testu SMTP.");
    } finally {
      setTestingSmtp(false);
    }
  };

  const totalTables = workspace.apps.reduce((sum, a) => sum + a.tables.length, 0);
  const totalRecords = workspace.apps.reduce(
    (sum, a) => sum + a.tables.reduce((tSum, t) => tSum + (t._count?.records || 0), 0),
    0
  );

  return (
    <div className="flex-1 flex flex-col h-full bg-[#f8fafc] overflow-y-auto">
      {/* Hlavička nastavení */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shrink-0 sticky top-0 z-20 shadow-2xs">
        <div className="flex items-center gap-3">
          <Link
            href={`/${workspace.slug}`}
            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-slate-100 transition-colors"
            title="Zpět do aplikací"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-600" />
              <span>Nastavení firmy a rozšíření</span>
            </h1>
            <p className="text-xs text-slate-500">
              Správa profilu firmy, vlastního loga, aktivních pluginů a záloh
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {storage && (
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs shadow-2xs">
              <HardDrive className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="text-slate-500 font-medium">Úložiště:</span>
              <span className="font-bold text-slate-800">
                {storage.usedFormatted} / {storage.limitFormatted}
              </span>
              <span className="text-[11px] text-slate-400 font-mono">({storage.percentage} %)</span>
            </div>
          )}
          {savedSuccess && (
            <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 animate-in fade-in">
              <Check className="w-3.5 h-3.5" /> Uloženo!
            </span>
          )}
          <button
            onClick={handleSaveSettings}
            disabled={saving}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Uložit změny</span>
          </button>
        </div>
      </div>

      {/* Přepínač záložek */}
      <div className="bg-white border-b border-slate-200 px-6 flex items-center gap-6 text-xs font-semibold shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab("company")}
          className={`py-3.5 border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === "company"
              ? "border-blue-600 text-blue-600 font-bold"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Moje firma a Logo</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("plugins")}
          className={`py-3.5 border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === "plugins"
              ? "border-blue-600 text-blue-600 font-bold"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Puzzle className="w-4 h-4" />
          <span>Pluginy a rozšíření</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-blue-100 text-blue-700 font-bold">
            {enabledPlugins.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("backup")}
          className={`py-3.5 border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === "backup"
              ? "border-blue-600 text-blue-600 font-bold"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Download className="w-4 h-4" />
          <span>Záloha celého systému (ZIP)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("profile")}
          className={`py-3.5 border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === "profile"
              ? "border-blue-600 text-blue-600 font-bold"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <User className="w-4 h-4" />
          <span>Můj profil a zabezpečení</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("smtp")}
          className={`py-3.5 border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === "smtp"
              ? "border-blue-600 text-blue-600 font-bold"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Mail className="w-4 h-4" />
          <span>E-mail a SMTP</span>
          {smtpHost && (
            <span className="w-2 h-2 rounded-full bg-emerald-500" title="SMTP nakonfigurováno" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("api")}
          className={`py-3.5 border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === "api"
              ? "border-blue-600 text-blue-600 font-bold"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Key className="w-4 h-4" />
          <span>Veřejné API a AI integrace</span>
          {apiKeys.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-100 text-emerald-700 font-bold">
              {apiKeys.length}
            </span>
          )}
        </button>
      </div>

      {/* Obsah aktivní záložky */}
      <div className="p-6 max-w-5xl w-full mx-auto space-y-6">
        {activeTab === "company" && (
          <CompanyTab
            storage={storage}
            companyName={companyName}
            setCompanyName={setCompanyName}
            primaryColor={primaryColor}
            setPrimaryColor={setPrimaryColor}
            logoUrl={logoUrl}
            setLogoUrl={setLogoUrl}
            ico={ico}
            setIco={setIco}
            dic={dic}
            setDic={setDic}
            web={web}
            setWeb={setWeb}
            street={street}
            setStreet={setStreet}
            city={city}
            setCity={setCity}
            zipCode={zipCode}
            setZipCode={setZipCode}
            email={email}
            setEmail={setEmail}
            phone={phone}
            setPhone={setPhone}
            saving={saving}
            handleSaveSettings={handleSaveSettings}
            handleLogoFileUpload={handleLogoFileUpload}
          />
        )}

        {activeTab === "plugins" && (
          <PluginsTab
            availablePlugins={AVAILABLE_PLUGINS}
            enabledPlugins={enabledPlugins}
            onTogglePlugin={handleTogglePlugin}
            handleSaveSettings={handleSaveSettings}
            saving={saving}
          />
        )}

        {activeTab === "backup" && (
          <BackupTab
            workspace={workspace}
            totalTables={totalTables}
            totalRecords={totalRecords}
            storage={storage}
            downloadingBackup={downloadingBackup}
            handleDownloadBackup={handleDownloadBackup}
          />
        )}

        {activeTab === "profile" && (
          <ProfileTab
            currentUser={currentUser}
            profileName={profileName}
            setProfileName={setProfileName}
            profileAvatar={profileAvatar}
            setProfileAvatar={setProfileAvatar}
            currentPassword={currentPassword}
            setCurrentPassword={setCurrentPassword}
            newPassword={newPassword}
            setNewPassword={setNewPassword}
            confirmPassword={confirmPassword}
            setConfirmPassword={setConfirmPassword}
            profileError={profileError}
            profileSuccess={profileSuccess}
            profileSaving={profileSaving}
            handleSaveProfile={handleSaveProfile}
            handleAvatarFileUpload={handleAvatarFileUpload}
          />
        )}

        {activeTab === "smtp" && (
          <SmtpTab
            smtpHost={smtpHost}
            setSmtpHost={setSmtpHost}
            smtpPort={smtpPort}
            setSmtpPort={setSmtpPort}
            smtpUser={smtpUser}
            setSmtpUser={setSmtpUser}
            smtpPass={smtpPass}
            setSmtpPass={setSmtpPass}
            smtpSecure={smtpSecure}
            setSmtpSecure={setSmtpSecure}
            smtpFromEmail={smtpFromEmail}
            setSmtpFromEmail={setSmtpFromEmail}
            smtpFromName={smtpFromName}
            setSmtpFromName={setSmtpFromName}
            saving={saving}
            handleSaveSettings={handleSaveSettings}
            testingSmtp={testingSmtp}
            testEmailRecipient={testEmailRecipient}
            setTestEmailRecipient={setTestEmailRecipient}
            handleTestSmtp={handleTestSmtp}
          />
        )}

        {activeTab === "api" && (
          <ApiKeysTab
            apiKeys={apiKeys}
            isLoadingApiKeys={isLoadingApiKeys}
            isCreatingKey={isCreatingKey}
            setIsCreatingKey={setIsCreatingKey}
            newKeyName={newKeyName}
            setNewKeyName={setNewKeyName}
            newKeyExpiration={newKeyExpiration}
            setNewKeyExpiration={setNewKeyExpiration}
            handleCreateApiKey={handleCreateApiKey}
            newlyCreatedToken={newlyCreatedToken}
            setNewlyCreatedToken={setNewlyCreatedToken}
            copiedToken={copiedToken}
            setCopiedToken={setCopiedToken}
            handleRevokeApiKey={handleRevokeApiKey}
          />
        )}
      </div>
    </div>
  );
}
