import type { MetricWidget, WidgetFilterRule } from "./widget-config-modal";

/** Získá platná pravidla filtru widgetu (včetně zpětné kompatibility se starým jedním filtrem). */
export function getWidgetFilterRules(widget: MetricWidget): WidgetFilterRule[] {
  if (Array.isArray(widget.filters) && widget.filters.length > 0) {
    return widget.filters.filter(
      (rule) => rule && rule.columnKey && String(rule.value ?? "").trim() !== ""
    );
  }

  // Zpětná kompatibilita: widgety uložené před zavedením více filtrů
  if (widget.filterColumnKey && widget.filterValue) {
    return [
      {
        id: "legacy-filter",
        columnKey: widget.filterColumnKey,
        operator: widget.filterOperator || "CONTAINS",
        value: widget.filterValue,
      },
    ];
  }

  return [];
}

/** Vyhodnotí jednu podmínku filtru pro konkrétní záznam. */
function matchesRule(
  record: { data?: Record<string, unknown> },
  rule: WidgetFilterRule
): boolean {
  const filterKey = rule.columnKey.toLowerCase();
  const directVal = record.data?.[rule.columnKey];
  let val = directVal !== undefined && directVal !== null ? String(directVal) : "";

  // Zpětná kompatibilita pro stavové sloupce bez přímé hodnoty
  if (!val && (filterKey === "stav" || filterKey === "status")) {
    val = String(record.data?.stav ?? record.data?.status ?? record.data?.stav_faktury ?? "");
  }

  const normalized = val.trim().toLowerCase();
  const target = String(rule.value ?? "").trim().toLowerCase();

  switch (rule.operator) {
    case "EQUALS":
      return normalized === target;
    case "NOT_EQUALS":
      return normalized !== target;
    case "NOT_CONTAINS":
      return !normalized.includes(target);
    case "CONTAINS":
    default:
      return normalized.includes(target);
  }
}

/**
 * Aplikuje filtr nakonfigurovaný na widgetu na sadu záznamů.
 * Podporuje více podmínek kombinovaných pomocí A (AND) nebo NEBO (OR).
 */
export function applyWidgetFilter<T extends { data?: Record<string, unknown> }>(
  records: T[],
  widget: MetricWidget
): T[] {
  const rules = getWidgetFilterRules(widget);
  if (rules.length === 0) return records;

  const useOr = widget.filterLogic === "OR";

  return records.filter((record) =>
    useOr
      ? rules.some((rule) => matchesRule(record, rule))
      : rules.every((rule) => matchesRule(record, rule))
  );
}
