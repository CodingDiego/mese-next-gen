/** Safe drill-down for loosely typed report JSON */

export function reportSection(obj: unknown, key: string): Record<string, unknown> | undefined {
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) return undefined;
  const v = (obj as Record<string, unknown>)[key];
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return undefined;
  return v as Record<string, unknown>;
}

export function reportValue(obj: Record<string, unknown> | undefined, key: string): unknown {
  return obj?.[key];
}
