import { ContactType } from "@prisma/client";

export function normalizeAddressKey(input: { addressLine1: string; zip: string }) {
  return `${normalizeText(input.addressLine1)}|${input.zip.trim()}`;
}

export function normalizeOwnerKey(input: {
  fullName: string;
  mailingAddress?: string | null;
  mailingZip?: string | null;
}) {
  return `${normalizeText(input.fullName)}|${normalizeText(input.mailingAddress ?? "")}|${input.mailingZip?.trim() ?? ""}`;
}

export function normalizeContactValue(type: ContactType, value: string) {
  const trimmed = value.trim();
  if (type === ContactType.EMAIL) return trimmed.toLowerCase();
  if (type !== ContactType.PHONE) return trimmed;

  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return trimmed;
}

export function normalizeText(value: string) {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}
