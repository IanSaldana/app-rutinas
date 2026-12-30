const KG_PER_LB = 0.45359237;

export function parseWeightKg(input: string, unit: 'kg' | 'lb'): number | null {
  const value = Number(input.trim().replace(',', '.'));
  if (!Number.isFinite(value) || value <= 0) return null;
  const kg = unit === 'lb' ? value * KG_PER_LB : value;
  return Math.round(kg * 100) / 100;
}

export function formatWeightInput(weightKg: number, unit: 'kg' | 'lb'): string {
  const value = unit === 'lb' ? weightKg / KG_PER_LB : weightKg;
  return String(Math.round(value * 10) / 10);
}
