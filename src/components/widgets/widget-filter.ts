import type { MetricWidget } from "./widget-config-modal";

/**
 * Aplikuje filtr nakonfigurovaný na widgetu na sadu záznamů.
 * Podporuje podmínky "obsahuje" (výchozí) a "rovná se".
 */
export function applyWidgetFilter<T extends { data?: Record<string, unknown> }>(
  records: T[],
  widget: MetricWidget
): T[] {
  if (!widget.filterColumnKey || !widget.filterValue) return records;

  const filterKey = widget.filterColumnKey.toLowerCase();
  const filterVal = widget.filterValue.trim().toLowerCase();
  const isEquals = widget.filterOperator === "EQUALS";

  return records.filter((r) => {
    const directVal = r.data?.[widget.filterColumnKey!];
    let val = directVal !== undefined && directVal !== null ? String(directVal) : "";
    // Zpětná kompatibilita pro stavové sloupce bez přímé hodnoty
    if (!val && (filterKey === "stav" || filterKey === "status")) {
      val = String(r.data?.stav ?? r.data?.status ?? r.data?.stav_faktury ?? "");
    }

    const normalized = val.trim().toLowerCase();
    return isEquals ? normalized === filterVal : normalized.includes(filterVal);
  });
}
