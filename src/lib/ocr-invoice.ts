import { createRequire } from "module";

export interface InvoiceItem {
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  vatRate: number;
  totalAmount: number;
}

export interface ExtractedInvoice {
  supplier: string;
  ico: string;
  dic: string;
  invoiceNumber: string;
  variableSymbol: string;
  issueDate: string;
  dueDate: string;
  totalAmount: number;
  currency: string;
  bankAccount: string;
  items: InvoiceItem[];
  rawText: string;
}

// Helper pro bezpečné načítání modulů v Next.js (zabraňuje problémům s Webpack bundlerem u nativních CJS závislostí)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let nodeRequire: any = null;
function getNodeRequire() {
  if (!nodeRequire) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if (typeof (globalThis as any).__non_webpack_require__ === "function") {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        nodeRequire = (globalThis as any).__non_webpack_require__;
        return nodeRequire;
      }
    } catch {}
    try {
      // eslint-disable-next-line no-eval
      nodeRequire = eval("require");
      return nodeRequire;
    } catch {
      nodeRequire = null;
    }
  }
  return nodeRequire;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getPdfModule(): Promise<any> {
  const req = getNodeRequire();
  if (req) {
    try {
      return req("pdf-parse");
    } catch (e) {
      console.warn("createRequire('pdf-parse') fallback to import:", e);
    }
  }
  return await import("pdf-parse");
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getTesseractModule(): Promise<any> {
  const req = getNodeRequire();
  if (req) {
    try {
      return req("tesseract.js");
    } catch (e) {
      console.warn("createRequire('tesseract.js') fallback to import:", e);
    }
  }
  return await import("tesseract.js");
}

// Parser položek faktury z textu
export function parseInvoiceItems(text: string): InvoiceItem[] {
  const items: InvoiceItem[] = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  let inItemsSection = false;
  let pendingDesc = "";

  const headerRegex = /(?:Polo[zž]ka|Ozna[cč]en[ií]\s+dod[aá]vky|N[aá]zev\s+zbo[zž][ií]|Popis\s+pln[eě]n[ií]|K[oó]d\s+Polo[zž]ka|P[rř]edm[eě]t)/i;
  const stopRegex = /^(?:Rekapitulace\s+DPH|Sou[cč]et\s+polo[zž]ek|Celkem\s+k\s+[uú]hrad[eě]|Z[aá]klad\s+DPH|Z[aá]klad\s+\d|QR\s+platba|Spole[cč]nost\s+je\s+zaps[aá]na|celkem\s+K[cč]|DPH\s*%\s*Z[aá]klad|Upozor[nň]ujeme)/i;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (!inItemsSection) {
      if (
        headerRegex.test(line) &&
        (line.includes("Cena") ||
          line.includes("Množ") ||
          line.includes("Mnoz") ||
          line.includes("DPH") ||
          line.includes("Celkem") ||
          line.includes("J. cena"))
      ) {
        inItemsSection = true;
      }
      continue;
    }

    if (stopRegex.test(line)) {
      break;
    }

    if (line.toLowerCase().startsWith("celkem kč") || line.toLowerCase().startsWith("celkem bez dph")) {
      break;
    }

    // Detekce řádku položky:
    // Text položky ... množství [jednotka] jednotková_cena ... celková_cena
    const rowMatch = line.match(
      /^(.+?)\s+(\d+(?:[,\.]\d+)?)\s*(ks|hod|m|bal|den|dny|měs|mes|rok|roky|roků|x)?\s+(-?\d+(?:\s\d{3})*[,\.]\d{2})\s+(?:(-?\d+(?:\s\d{3})*[,\.]\d{2})\s+)?(?:(\d{1,2})\s*(?:%|%D)?\s+)?(?:(-?\d+(?:\s\d{3})*[,\.]\d{2})\s+)?(-?\d+(?:\s\d{3})*[,\.]\d{2})$/i
    );

    if (rowMatch) {
      let desc = rowMatch[1].trim();
      desc = desc.replace(/^[A-Za-z0-9_\-\.]{1,6}\s*\t+\s*/, "").replace(/\t+/g, " ").trim();
      if (pendingDesc) {
        desc = `${pendingDesc} ${desc}`.trim();
        pendingDesc = "";
      }

      const qty = parseFloat(rowMatch[2].replace(",", "."));
      const unit = rowMatch[3] || "ks";
      const unitPrice = parseFloat(rowMatch[4].replace(/\s/g, "").replace(",", "."));
      const vatRate = rowMatch[6] ? parseInt(rowMatch[6]) : 21;
      const totalAmount = parseFloat(rowMatch[8].replace(/\s/g, "").replace(",", "."));

      items.push({
        description: desc,
        quantity: isNaN(qty) ? 1 : qty,
        unit: unit,
        unitPrice: isNaN(unitPrice) ? totalAmount : unitPrice,
        vatRate: isNaN(vatRate) ? 21 : vatRate,
        totalAmount: isNaN(totalAmount) ? unitPrice : totalAmount,
      });
    } else {
      if (!stopRegex.test(line) && line.length > 2) {
        pendingDesc = pendingDesc ? `${pendingDesc} ${line}` : line;
      }
    }
  }

  // Fallback: pokus o nalezení jednoduchých položek s částkou
  if (items.length === 0) {
    for (const line of lines) {
      if (stopRegex.test(line)) continue;
      const m = line.match(
        /^([A-Za-zěščřžýáíéůúďťňĚŠČŘŽÝÁÍÉŮÚĎŤŇ\s\(\)\d\.\,\-\/]{4,50})\s+(\d+(?:[,\.]\d+)?)\s*(ks|hod)?\s+(-?\d+[,\.]\d{2})\s*(?:Kč|CZK|EUR)?$/i
      );
      if (m) {
        const q = parseFloat(m[2].replace(",", "."));
        const u = parseFloat(m[4].replace(",", "."));
        items.push({
          description: m[1].trim(),
          quantity: isNaN(q) ? 1 : q,
          unit: m[3] || "ks",
          unitPrice: isNaN(u) ? 0 : u,
          vatRate: 21,
          totalAmount: (isNaN(u) ? 0 : u) * (isNaN(q) ? 1 : q),
        });
      }
    }
  }

  return items;
}

// Inteligentní regex parser pro české a evropské faktury (odolný vůči diakritice i OCR chybám)
export function parseInvoiceText(text: string): ExtractedInvoice {
  const result: ExtractedInvoice = {
    supplier: "",
    ico: "",
    dic: "",
    invoiceNumber: "",
    variableSymbol: "",
    issueDate: "",
    dueDate: "",
    totalAmount: 0,
    currency: "CZK",
    bankAccount: "",
    items: [],
    rawText: text,
  };

  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // 1. Dodavatel
  const supplierHeaderMatch = text.match(/(?:Dodavatel|Dod[aá]vaj[ií]c[ií])[:\s\r\n]+([^\n\r]+)/i);
  if (supplierHeaderMatch && !supplierHeaderMatch[1].match(/^(?:I[ČC]|DI[ČC]|Tel|Email)/i)) {
    result.supplier = supplierHeaderMatch[1].trim();
  }
  if (!result.supplier) {
    for (const line of lines.slice(0, 10)) {
      if (
        line.match(/\b(?:s\.r\.o\.|a\.s\.|spol\.\s*s\s*r\.o\.|v\.o\.s\.|z\.s\.)\b/i) &&
        !line.match(/^(?:Odb[eě]ratel|Z[aá]kazn[ií]k)/i)
      ) {
        result.supplier = line.replace(/^(?:Da[ňn]ov[yý]\s*doklad|Faktura)\s*/i, "").trim();
        break;
      }
    }
  }
  if (!result.supplier) {
    for (const line of lines.slice(0, 8)) {
      if (
        line.length > 3 &&
        !line.toLowerCase().includes("faktura") &&
        !line.toLowerCase().includes("doklad") &&
        !line.toLowerCase().includes("odběratel") &&
        !line.toLowerCase().includes("odberatel") &&
        !/^\d+$/.test(line)
      ) {
        result.supplier = line;
        break;
      }
    }
  }

  // 2. IČO
  const icoMatch =
    text.match(/(?:I[ČC]O?|I[ČC]|Identifika[čc]n[ií]\s*[čc][ií]slo)[:\s]+(\d{8})/i) ||
    text.match(/\b(\d{8})\b/);
  if (icoMatch) {
    result.ico = icoMatch[1];
  }

  // 3. DIČ
  const dicMatch =
    text.match(/(?:DI[ČC]|VAT\s*ID)[:\s]+(CZ\d{8,10})/i) ||
    text.match(/\b(CZ\d{8,10})\b/i);
  if (dicMatch) {
    result.dic = dicMatch[1].toUpperCase();
  }

  // 4. Číslo faktury / Evidenční číslo / Doklad
  const invPatterns = [
    /(?:Eviden[čc]n[ií]\s*[čc][ií]slo(?:\s+da[ňn]ov[eé]ho\s+dokladu)?|Faktura\s*[-–]?\s*da[ňn]ov[yý]\s*doklad\s*[čc]\.?|Faktura\s*[čc]\.?|[ČC][ií]slo\s*(?:faktury|dokladu)|Da[ňn]ov[yý]\s*doklad\s*[čc]\.?|Doklad\s*[čc]\.?|Invoice\s*(?:no\.?|number))[:\s\r\n]+([A-Z0-9\/\-]*\d[A-Z0-9\/\-]*)/i,
    /(?:^|\n)\s*[čc]\.?\s*([0-9]{5,})/i,
    /(?:^|\n)\s*Da[ňn]ov[yý]\s*doklad[^\n]*\n[^\n]*\n\s*[čc]\.?\s*([0-9]{5,})/i,
  ];
  for (const pat of invPatterns) {
    const m = text.match(pat);
    if (m && m[1]) {
      result.invoiceNumber = m[1].trim();
      break;
    }
  }

  // 5. Variabilní symbol
  const vsMatch = text.match(
    /(?:Variabiln[ií]\s*symbol|Var\.?\s*symbol|k\s*VS|VS)[:\s\r\n]+(\d+)/i
  );
  if (vsMatch) {
    result.variableSymbol = vsMatch[1].trim();
  } else if (result.invoiceNumber && /^\d+$/.test(result.invoiceNumber)) {
    result.variableSymbol = result.invoiceNumber;
  }

  // 6. Datum vystavení
  const issueMatch = text.match(
    /(?:Datum\s*vystaven[ií]|Vystaveno|Datum\s*dokladu)[:\s\t]+(\d{1,2}\s*[\.\/]\s*\d{1,2}\s*[\.\/]\s*\d{4})/i
  );
  if (issueMatch) {
    result.issueDate = normalizeDate(issueMatch[1]);
  }

  // 7. Datum splatnosti
  const dueMatch =
    text.match(/(?:Datum\s*splatnost[ií]|Splatnost|Splatn[eé]\s*do)[:\s\t]+(\d{1,2}\s*[\.\/]\s*\d{1,2}\s*[\.\/]\s*\d{4})/i) ||
    text.match(/(?:Uhrazeno|Zaplaceno)[:\s\t]+(\d{1,2}\s*[\.\/]\s*\d{1,2}\s*[\.\/]\s*\d{4})/i) ||
    text.match(/(?:DUZP|Datum\s*(?:zdaniteln[eé]ho\s*pln[eě]n[ií]|p[rř]ijat[eé]\s*platby))[:\s\t]+(\d{1,2}\s*[\.\/]\s*\d{1,2}\s*[\.\/]\s*\d{4})/i);

  if (dueMatch) {
    result.dueDate = normalizeDate(dueMatch[1]);
  } else if (result.issueDate) {
    result.dueDate = result.issueDate;
  }

  // 8. Částka celkem / K úhradě
  const allMatches = [...text.matchAll(/(?:^|\n)[^\n]*?(?:Celkem|K\s*[uú]hrad[eě])[\s:\t]+([0-9\s]+[,\.][0-9]{2})\s*(K[čc]|CZK|EUR|€)?/gi)];
  if (allMatches.length > 0) {
    const lastMatch = allMatches[allMatches.length - 1];
    const rawVal = lastMatch[1].replace(/\s+/g, "").replace(",", ".");
    const parsed = parseFloat(rawVal);
    if (!isNaN(parsed) && parsed >= 0) {
      result.totalAmount = parsed;
      if (lastMatch[2]) {
        const cur = lastMatch[2].toUpperCase();
        result.currency = cur === "€" || cur === "EUR" ? "EUR" : "CZK";
      }
    }
  }

  if (result.totalAmount === 0 && !allMatches.length) {
    const celkemRegexes = [
      /(?:Celkem\s*k\s*[uú]hrad[eě]|K\s*[uú]hrad[eě]\s*celkem|[ČC][aá]stka\s*k\s*[uú]hrad[eě]|Celkem\s*s\s*DPH|K\s*[uú]hrad[eě])[\s:\t]+([0-9\s]+(?:[,\.][0-9]{2}))\s*(K[čc]|CZK|EUR|€)?/i,
      /(?:^|\n)[^\n]*?(?:Celkem|Total)[\s:\t]+([0-9\s]+[,\.][0-9]{2})\s*(K[čc]|CZK|EUR|€)/i,
      /(?:^|\n)[^\n]*?(?:Celkem|Total)[\s:\t]+([0-9\s]+[,\.][0-9]{2})/i,
    ];
    for (const reg of celkemRegexes) {
      const m = text.match(reg);
      if (m) {
        const rawVal = m[1].replace(/\s+/g, "").replace(",", ".");
        const parsed = parseFloat(rawVal);
        if (!isNaN(parsed) && parsed >= 0) {
          result.totalAmount = parsed;
          if (m[2]) {
            const cur = m[2].toUpperCase();
            result.currency = cur === "€" || cur === "EUR" ? "EUR" : "CZK";
          }
          break;
        }
      }
    }
  }

  // 9. Číslo účtu / IBAN
  const accMatch =
    text.match(/(?:[ČC][ií]slo\s*[uú][čc]tu|Bankovn[ií]\s*spojen[ií]|[ÚU][čc]et)[:\s]+([0-9\/\-]+)/i) ||
    text.match(/(?:IBAN)[:\s]+([A-Z0-9\s]{15,34})/i) ||
    text.match(/\b(?:\d{1,6}-)?\d{2,10}\/\d{4}\b/);
  if (accMatch) {
    result.bankAccount = accMatch[1] ? accMatch[1].trim() : accMatch[0].trim();
  }

  // 10. Položky faktury
  result.items = parseInvoiceItems(text);

  return result;
}

function normalizeDate(rawDate: string): string {
  try {
    const parts = rawDate.replace(/\s+/g, "").split(/[\.\/]/);
    if (parts.length >= 3) {
      const day = parts[0].padStart(2, "0");
      const month = parts[1].padStart(2, "0");
      const year = parts[2];
      return `${year}-${month}-${day}`;
    }
  } catch {
    // fallback
  }
  return rawDate;
}

// Vytěžení z PDF nebo obrázku
export async function extractInvoiceFromBuffer(
  buffer: Buffer,
  mimeType: string
): Promise<ExtractedInvoice> {
  let extractedText = "";

  if (mimeType === "application/pdf") {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let pdfParser: any = null;
    try {
      const pdfModule = await getPdfModule();
      if (pdfModule.PDFParse) {
        pdfParser = new pdfModule.PDFParse({ data: buffer });
        const data = await pdfParser.getText();
        extractedText = data.text || "";
      } else if (typeof pdfModule === "function") {
        const data = await pdfModule(buffer);
        extractedText = data.text || "";
      }
    } catch (e) {
      console.warn("pdf-parse text extraction failed:", e);
    }

    // Pokud PDF neobsahuje textovou vrstvu (skenovaný dokument), vykreslíme screenshot a použijeme Tesseract OCR
    if (!extractedText.trim() && pdfParser && typeof pdfParser.getScreenshot === "function") {
      try {
        const screenshot = await pdfParser.getScreenshot({ imageBuffer: true });
        if (screenshot.pages && screenshot.pages.length > 0 && screenshot.pages[0].data) {
          const imgBuf = Buffer.from(screenshot.pages[0].data);
          const req = getNodeRequire();
          let workerPath: string | undefined = undefined;
          if (req) {
            try {
              workerPath = req.resolve("tesseract.js/src/worker-script/node/index.js");
            } catch {}
          }
          const Tesseract = await getTesseractModule();
          const worker = await Tesseract.createWorker("ces+eng", undefined, workerPath ? { workerPath } : {});
          const ret = await worker.recognize(imgBuf);
          await worker.terminate();
          extractedText = ret.data.text || "";
        }
      } catch (err) {
        console.warn("Fallback screenshot OCR failed:", err);
      }
    }

    if (pdfParser && typeof pdfParser.destroy === "function") {
      try {
        await pdfParser.destroy();
      } catch {}
    }
  }

  // Pokud je to obrázek (JPEG, PNG) nebo fallback
  if (!extractedText.trim() && (mimeType.startsWith("image/") || mimeType === "application/pdf")) {
    try {
      const ocrPromise = (async () => {
        const req = getNodeRequire();
        let workerPath: string | undefined = undefined;
        if (req) {
          try {
            workerPath = req.resolve("tesseract.js/src/worker-script/node/index.js");
          } catch {}
        }
        const Tesseract = await getTesseractModule();
        const worker = await Tesseract.createWorker("ces+eng", undefined, workerPath ? { workerPath } : {});
        const ret = await worker.recognize(buffer);
        await worker.terminate();
        return ret.data.text || "";
      })();

      const timeoutPromise = new Promise<string>((_, reject) =>
        setTimeout(() => reject(new Error("OCR timeout")), 15000)
      );

      extractedText = await Promise.race([ocrPromise, timeoutPromise]);
    } catch (err) {
      console.warn("Tesseract OCR fallback error / timeout:", err);
    }
  }

  return parseInvoiceText(extractedText);
}
