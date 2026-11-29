const MONEY_PATTERN = /^\\d{1,16}(?:\\.\\d{1,4})?$/;
const SCALE = 10_000n;

export function parseMoneyUnits(value: string): bigint | null {
  const normalized = value.trim();
  if (!MONEY_PATTERN.test(normalized)) return null;
  const [whole, fraction = ''] = normalized.split('.');
  return BigInt(whole) * SCALE + BigInt(fraction.padEnd(4, '0'));
}

export function formatMoneyUnits(value: bigint): string {
  const whole = value / SCALE;
  const fraction = (value % SCALE).toString().padStart(4, '0');
  return `${whole}.${fraction}`;
}

export function sumMoney(values: readonly string[]): bigint | null {
  let total = 0n;
  for (const value of values) {
    const parsed = parseMoneyUnits(value);
    if (parsed === null) return null;
    total += parsed;
  }
  return total;
}

export function isSingleSidedPositive(debit: string, credit: string): boolean {
  const debitUnits = parseMoneyUnits(debit);
  const creditUnits = parseMoneyUnits(credit);
  if (debitUnits === null || creditUnits === null) return false;
  return (debitUnits > 0n) !== (creditUnits > 0n);
}
