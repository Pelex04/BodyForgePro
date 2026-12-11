// Malawian mobile numbers. Airtel uses 098 and 099, TNM uses 088 and 089.

export type Operator = "airtel" | "tnm";

const OPERATOR_PREFIXES: Record<Operator, string[]> = {
  airtel: ["98", "99"],
  tnm: ["88", "89"],
};

export const isOperator = (value: unknown): value is Operator =>
  value === "airtel" || value === "tnm";

/**
 * Returns the number in local format (0 followed by 9 digits), or null when
 * the number is not valid for the chosen operator.
 */
export function normalisePhone(raw: string, operator: Operator): string | null {
  const digits = raw.replace(/[\s\-()]/g, "").replace(/^\+/, "");

  let local: string;
  if (/^265\d{9}$/.test(digits)) {
    local = digits.slice(3);
  } else if (/^0\d{9}$/.test(digits)) {
    local = digits.slice(1);
  } else if (/^\d{9}$/.test(digits)) {
    local = digits;
  } else {
    return null;
  }

  const prefix = local.slice(0, 2);
  return OPERATOR_PREFIXES[operator].includes(prefix) ? `0${local}` : null;
}
