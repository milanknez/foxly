"use client";

import React from "react";
import Link from "next/link";
import { ExternalLink, Clock, ShieldCheck, Database, Printer } from "lucide-react";
import { formatDateTime } from "@/lib/utils";

interface RecordAuditTabProps {
  record: {
    id: string;
    source: string;
    createdAt: string;
  };
  workspaceSlug: string;
  appId: string;
  tableId: string;
}

export default function RecordAuditTab({
  record,
  workspaceSlug,
  appId,
  tableId,
}: RecordAuditTabProps) {
  return (
    <div className="space-y-4 text-xs">
      <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <Database className="w-3.5 h-3.5 text-blue-600" />
          <span>Systémová metadata záznamu</span>
        </h4>

        <div className="flex items-center justify-between py-1.5 border-b border-slate-200">
          <span className="text-slate-500 font-medium">Unikátní ID:</span>
          <span className="font-mono text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
            {record.id}
          </span>
        </div>

        <div className="flex items-center justify-between py-1.5 border-b border-slate-200">
          <span className="text-slate-500 font-medium">Zdroj dat:</span>
          <span className="font-semibold text-slate-800 bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
            {record.source}
          </span>
        </div>

        <div className="flex items-center justify-between py-1.5 border-b border-slate-200">
          <span className="text-slate-500 font-medium">Datum a čas vytvoření:</span>
          <span className="text-slate-800 font-medium flex items-center gap-1">
            <Clock className="w-3 h-3 text-slate-400" />
            {formatDateTime(record.createdAt)}
          </span>
        </div>

        <div className="flex items-center justify-between py-2">
          <span className="text-slate-500 font-medium">Tisková šablona:</span>
          <Link
            href={`/${workspaceSlug}/${appId}/${tableId}/record/${record.id}`}
            className="px-3 py-1.5 bg-white hover:bg-slate-100 text-blue-700 border border-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs"
          >
            <Printer className="w-3.5 h-3.5 text-blue-600" />
            <span>Otevřít tiskovou sestavu A4</span>
            <ExternalLink className="w-3 h-3 text-slate-400 ml-0.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
