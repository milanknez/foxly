import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { enqueueEmail } from "@/lib/email-queue-service";
import { sendEmail, SmtpConfig } from "@/lib/email-service";
import fs from "fs/promises";
import path from "path";

async function resolveAttachment(
  urlOrPath: string,
  preferredName?: string
): Promise<{ filename: string; path?: string; content?: Buffer }> {
  let filename = preferredName?.trim() || "";
  try {
    const urlObj = new URL(urlOrPath, "http://localhost");
    const extName = urlObj.pathname.substring(urlObj.pathname.lastIndexOf("/") + 1);
    if (!filename && extName && extName.includes(".")) {
      filename = extName;
    }
  } catch {
    // ignore
  }
  if (!filename) filename = "priloha.pdf";

  // Pokud je soubor v lokálním PVC úložišti (/uploads/...)
  if (urlOrPath.includes("/uploads/")) {
    const relativePart = urlOrPath.substring(urlOrPath.indexOf("/uploads/") + "/uploads/".length);
    const localFsPath = path.join(process.cwd(), "public", "uploads", relativePart);
    try {
      const stats = await fs.stat(localFsPath);
      if (stats.isFile()) {
        const content = await fs.readFile(localFsPath);
        return { filename, content };
      }
    } catch (e) {
      console.warn("Could not read local attachment from disk, fallback to url:", localFsPath, e);
    }
  }

  return { filename, path: urlOrPath };
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ workspaceSlug: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Neautorizováno" }, { status: 401 });
    }

    const { workspaceSlug } = await params;
    const body = await req.json();
    const { to, subject, message, recordId, rawAttachments } = body;

    if (!to || typeof to !== "string" || !to.trim()) {
      return NextResponse.json({ error: "Příjemce je povinný" }, { status: 400 });
    }
    if (!subject || typeof subject !== "string" || !subject.trim()) {
      return NextResponse.json({ error: "Předmět je povinný" }, { status: 400 });
    }
    if (!message || typeof message !== "string" || !message.trim()) {
      return NextResponse.json({ error: "Zpráva je povinná" }, { status: 400 });
    }

    const workspace = await db.workspace.findUnique({
      where: { slug: workspaceSlug },
      select: {
        id: true,
        plugins: true,
        companyDetails: true,
      },
    });

    if (!workspace) {
      return NextResponse.json({ error: "Pracovní prostor nenalezen" }, { status: 404 });
    }

    const companyDetails = (workspace.companyDetails as Record<string, any>) || {};
    const plugins = (Array.isArray(workspace.plugins) ? workspace.plugins : []) as string[];
    const isQueueEnabled = plugins.includes("email_queue");
    const queueDelaySeconds = Number(companyDetails.emailQueueDelay || 60);
    const smtpConfig = companyDetails.smtp as SmtpConfig | undefined;

    // Zpracování příloh
    const attachments: Array<{ filename: string; path?: string; content?: Buffer | string }> = [];
    if (Array.isArray(rawAttachments)) {
      for (const item of rawAttachments) {
        if (item && item.url) {
          const resolved = await resolveAttachment(item.url, item.filename);
          attachments.push(resolved);
        }
      }
    }

    const formattedHtml = `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #1e293b; white-space: pre-wrap;">${message}</div>`;

    if (isQueueEnabled) {
      const queuedItem = await enqueueEmail({
        workspaceId: workspace.id,
        recordId: recordId || null,
        to: to.trim(),
        subject: subject.trim(),
        body: message,
        html: formattedHtml,
        attachments: attachments.length > 0 ? attachments : undefined,
        delaySeconds: queueDelaySeconds,
      });

      const scheduledTimeStr = new Intl.DateTimeFormat("cs-CZ", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }).format(new Date(queuedItem.scheduledFor));

      return NextResponse.json({
        success: true,
        queued: true,
        scheduledFor: queuedItem.scheduledFor,
        attachmentsCount: attachments.length,
        message: `E-mail byl zařazen do fronty (naplánováno na ${scheduledTimeStr})${attachments.length > 0 ? ` s ${attachments.length} přílohami` : ""}`,
      });
    }

    // Pokud fronta není zapnutá, odešleme ihned přes SMTP
    const emailRes = await sendEmail({
      smtpConfig,
      to: to.trim(),
      subject: subject.trim(),
      text: message,
      html: formattedHtml,
      attachments: attachments.length > 0 ? attachments : undefined,
    });

    if (!emailRes.success) {
      return NextResponse.json(
        { error: emailRes.error || "Odeslání e-mailu selhalo" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      queued: false,
      attachmentsCount: attachments.length,
      message: `E-mail byl úspěšně odeslán na ${to}${attachments.length > 0 ? ` s ${attachments.length} přílohami` : ""}`,
    });
  } catch (error: any) {
    console.error("Chyba při odesílání e-mailu:", error);
    return NextResponse.json(
      { error: error.message || "Chyba serveru" },
      { status: 500 }
    );
  }
}
