export const MET_LIMITS = { min: 1, max: 20 } as const;
export const DEFAULT_MET = 4;

export function parseMet(input: string): number | null {
  const text = input.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  const value = Number(text);
  return value >= MET_LIMITS.min && value <= MET_LIMITS.max ? value : null;
}
