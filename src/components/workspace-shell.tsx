"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

interface WorkspaceShellProps {
  header: React.ReactElement<any>;
  sidebar: React.ReactElement<any>;
  children: React.ReactNode;
}

/**
 * Kostra pracovního prostoru.
 * Na mobilu se postranní panel chová jako off-canvas zásuvka,
 * na desktopu zůstává statický vedle obsahu.
 */
export default function WorkspaceShell({
  header,
  sidebar,
  children,
}: WorkspaceShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const pathname = usePathname();

  // Po přechodu na jinou stránku zásuvku vždy zavřít
  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  // Zamknout scroll stránky, dokud je zásuvka otevřená + zavírání klávesou Escape
  useEffect(() => {
    if (!mobileNavOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileNavOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileNavOpen]);

  return (
    <div className="h-[100dvh] bg-slate-100 flex flex-col overflow-hidden">
      {React.cloneElement(header, {
        onMenuClick: () => setMobileNavOpen(true),
      })}

      <div className="flex-1 flex overflow-hidden min-h-0">
        {React.cloneElement(sidebar, {
          isOpen: mobileNavOpen,
          onClose: () => setMobileNavOpen(false),
        })}

        {/* Tmavé pozadí za mobilní zásuvkou */}
        {mobileNavOpen && (
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 md:hidden"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
        )}

        <main className="flex-1 flex flex-col min-w-0 overflow-y-auto bg-slate-100">
          {children}
        </main>
      </div>
    </div>
  );
}
