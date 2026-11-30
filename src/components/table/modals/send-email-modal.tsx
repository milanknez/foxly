"use client";

import React, { useState, useEffect, useRef } from "react";
import { Mail, X, Send, Loader2, Clock, Paperclip, FileText, Trash2, Plus, UploadCloud } from "lucide-react";
import { useDialog } from "@/components/ui/dialog-provider";

export interface AttachmentItem {
  id: string;
  filename: string;
  url: string;
  source: "row" | "upload";
}

interface Column {
  id: string;
  key: string;
  label?: string;
  name?: string;
  type: string;
}

interface SendEmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  workspaceSlug: string;
  defaultTo?: string;
  defaultSubject?: string;
  recordId?: string | null;
  recordData?: Record<string, unknown> | null;
  columns?: Column[];
  onSuccess?: () => void;
  onToast?: (msg: string, type?: "success" | "error" | "info") => void;
}

export function SendEmailModal({
  isOpen,
  onClose,
  workspaceSlug,
  defaultTo = "",
  defaultSubject = "",
  recordId,
  recordData,
  columns = [],
  onSuccess,
  onToast,
}: SendEmailModalProps) {
  const { alert } = useDialog();
  const [to, setTo] = useState(defaultTo);
  const [subject, setSubject] = useState(defaultSubject);
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Zjistíme dostupné přílohy z označeného řádku (sloupce typu ATTACHMENT, FILE, IMAGE nebo pole obsahující URL/soubor)
  useEffect(() => {
    if (isOpen) {
      setTo(defaultTo || "");
      setSubject(defaultSubject || "");
      setMessage("");

      const initialAttachments: AttachmentItem[] = [];

      if (recordData) {
        columns.forEach((col) => {
          const val = recordData[col.key];
          const typeUpper = (col.type || "").toUpperCase();
          const colLabel = col.label || col.name || col.key;

          // Pokud je sloupec typu soubor / příloha nebo text končící na běžné přípony
          const isFileCol =
            typeUpper === "ATTACHMENT" ||
            typeUpper === "FILE" ||
            typeUpper === "IMAGE" ||
            col.key.toLowerCase().includes("file") ||
            col.key.toLowerCase().includes("priloha") ||
            col.key.toLowerCase().includes("pdf");

          if (val && typeof val === "string" && val.trim()) {
            const trimmed = val.trim();
            if (
              isFileCol ||
              trimmed.startsWith("/uploads/") ||
              trimmed.startsWith("http://") ||
              trimmed.startsWith("https://") ||
              /\.(pdf|docx?|xlsx?|png|jpe?g|webp|csv|txt)$/i.test(trimmed)
            ) {
              const filenameFromUrl = trimmed.split("/").pop() || `${colLabel}.pdf`;
              initialAttachments.push({
                id: `row-${col.key}`,
                filename: filenameFromUrl,
                url: trimmed,
                source: "row",
              });
            }
          }
        });
      }

      setAttachments(initialAttachments);
    }
  }, [isOpen, defaultTo, defaultSubject, recordData, columns]);

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const formData = new FormData();
        formData.append("file", file);
        formData.append("workspaceSlug", workspaceSlug);

        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `Chyba při nahrávání souboru ${file.name}`);
        }

        setAttachments((prev) => [
          ...prev,
          {
            id: `upload-${Date.now()}-${i}`,
            filename: file.name,
            url: data.url,
            source: "upload",
          },
        ]);
      }
    } catch (err: any) {
      alert({
        title: "Chyba nahrávání",
        message: err.message || "Nepodařilo se nahrát soubor.",
        variant: "error",
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!to.trim()) {
      alert({
        title: "Chybí příjemce",
        message: "Zadejte prosím e-mailovou adresu příjemce.",
        variant: "error",
      });
      return;
    }
    if (!subject.trim()) {
      alert({
        title: "Chybí předmět",
        message: "Zadejte prosím předmět e-mailu.",
        variant: "error",
      });
      return;
    }
    if (!message.trim()) {
      alert({
        title: "Chybí zpráva",
        message: "Napište prosím text e-mailu.",
        variant: "error",
      });
      return;
    }

    try {
      setIsSending(true);

      const res = await fetch(`/api/workspaces/${encodeURIComponent(workspaceSlug)}/send-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: to.trim(),
          subject: subject.trim(),
          message: message.trim(),
          recordId: recordId || undefined,
          rawAttachments: attachments.map((a) => ({
            filename: a.filename,
            url: a.url,
          })),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Nepodařilo se odeslat e-mail");
      }

      const msg = data.message || (data.queued ? "E-mail byl zařazen do fronty" : "E-mail byl odeslán");

      if (onToast) {
        onToast(msg, "success");
      } else {
        alert({
          title: data.queued ? "Zařazeno do fronty" : "Odesláno",
          message: msg,
          variant: "success",
        });
      }

      onSuccess?.();
      onClose();
    } catch (err: any) {
      alert({
        title: "Chyba při odesílání",
        message: err.message || "Nepodařilo se odeslat e-mail.",
        variant: "error",
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200 z-10 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1e60f0] border border-blue-100 flex items-center justify-center">
              <Mail className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-800">Odeslat e-mail</h2>
              <p className="text-[11px] text-slate-500">
                Při aktivní frontě e-mailů bude zpráva zařazena do plánu odeslání.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Příjemce <span className="text-rose-500">*</span>
            </label>
            <input
              type="email"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="klient@firma.cz"
              disabled={isSending}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1e60f0] focus:outline-none focus:ring-1 focus:ring-[#1e60f0] bg-white disabled:bg-slate-50 shadow-2xs"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Předmět <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Předmět e-mailu..."
              disabled={isSending}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1e60f0] focus:outline-none focus:ring-1 focus:ring-[#1e60f0] bg-white disabled:bg-slate-50 shadow-2xs"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Zpráva <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Napište text zprávy..."
              disabled={isSending}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1e60f0] focus:outline-none focus:ring-1 focus:ring-[#1e60f0] bg-white disabled:bg-slate-50 shadow-2xs resize-none"
              required
            />
          </div>

          {/* Sekce Přílohy */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Přílohy ({attachments.length})
              </label>

              <button
                type="button"
                disabled={isSending || isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1e60f0] hover:text-[#1850cb] hover:underline cursor-pointer"
              >
                {isUploading ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <UploadCloud className="w-3 h-3" />
                )}
                <span>{isUploading ? "Nahrávám..." : "Připojit soubor z PC"}</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={handleFileUpload}
              />
            </div>

            {attachments.length === 0 ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border border-dashed border-slate-200 rounded-xl p-3 text-center text-slate-400 hover:text-slate-600 hover:border-slate-300 hover:bg-slate-50/50 transition-colors cursor-pointer"
              >
                <Paperclip className="w-4 h-4 mx-auto mb-1 text-slate-300" />
                <p className="text-[11px]">Žádné přílohy. Klikněte pro nahrání souboru.</p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span className="truncate text-[11px] font-medium" title={att.filename}>
                        {att.filename}
                      </span>
                      {att.source === "row" && (
                        <span className="text-[9px] bg-blue-100 text-blue-700 px-1.5 py-0.2 rounded font-semibold shrink-0">
                          Z řádku
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAttachment(att.id)}
                      disabled={isSending}
                      className="text-slate-400 hover:text-rose-500 p-1 transition-colors cursor-pointer shrink-0"
                      title="Odebrat přílohu"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer buttons */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Odeslání přes firemní SMTP</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSending}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Zrušit
              </button>
              <button
                type="submit"
                disabled={isSending || isUploading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1e60f0] hover:bg-[#1850cb] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:shadow cursor-pointer disabled:opacity-50"
              >
                {isSending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Zpracovávám...
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    Odeslat
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
