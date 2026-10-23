const BD_PHONE_PATTERN = /^(\+?88)?01[3-9][0-9]{8}$/

export function normalizeBangladeshiPhone(value: string): string | null {
  const trimmed = value.trim()
  if (!BD_PHONE_PATTERN.test(trimmed)) return null
  const normalized = trimmed.replace(/^\+?88/, '')
  return /^01[3-9][0-9]{8}$/.test(normalized) ? normalized : null
}
