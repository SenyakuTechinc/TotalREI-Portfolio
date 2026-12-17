import { AddressInput, Coordinates, NormalizedAddress } from "./maps-provider.interface";

const streetSuffixes: Record<string, string> = {
  ALLEY: "ALY",
  AVENUE: "AVE",
  BOULEVARD: "BLVD",
  CIRCLE: "CIR",
  COURT: "CT",
  DRIVE: "DR",
  HIGHWAY: "HWY",
  LANE: "LN",
  PARKWAY: "PKWY",
  PLACE: "PL",
  ROAD: "RD",
  STREET: "ST",
  TERRACE: "TER"
};

export function normalizeStreetLine(value: string) {
  const words = normalizeWhitespace(value)
    .replace(/[.,#]/g, "")
    .toUpperCase()
    .split(" ")
    .map((word) => streetSuffixes[word] ?? word);

  return words.join(" ");
}

export function normalizeZip(value: string) {
  return normalizeWhitespace(value).slice(0, 5);
}

export function titleCaseAddress(value: string) {
  return value
    .toLowerCase()
    .split(" ")
    .map((word) => {
      if (/^\d/.test(word)) return word.toUpperCase();
      return `${word.slice(0, 1).toUpperCase()}${word.slice(1)}`;
    })
    .join(" ");
}

export function normalizeAddressLocally(input: AddressInput): NormalizedAddress {
  const addressLine1 = normalizeStreetLine(input.addressLine1);
  const normalizedCity = normalizeWhitespace(input.city).toUpperCase();
  const city = titleCaseAddress(normalizedCity);
  const state = normalizeWhitespace(input.state).toUpperCase();
  const zip = normalizeZip(input.zip);
  const displayAddressLine1 = titleCaseAddress(addressLine1);

  return {
    addressLine1,
    displayAddressLine1,
    city,
    state,
    zip,
    formattedAddress: `${displayAddressLine1}, ${city}, ${state} ${zip}`,
    latitude: finiteNumber(input.latitude) ?? deterministicCoordinate(input, "lat"),
    longitude: finiteNumber(input.longitude) ?? deterministicCoordinate(input, "lng"),
    provider: "fake"
  };
}

export function haversineDistanceMiles(from: Coordinates, to: Coordinates) {
  const earthRadiusMiles = 3958.8;
  const dLat = toRadians(to.latitude - from.latitude);
  const dLng = toRadians(to.longitude - from.longitude);
  const lat1 = toRadians(from.latitude);
  const lat2 = toRadians(to.latitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((earthRadiusMiles * c).toFixed(2));
}

export function finiteNumber(value?: number | null) {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export function normalizeWhitespace(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

function deterministicCoordinate(input: AddressInput, axis: "lat" | "lng") {
  const seed = `${normalizeStreetLine(input.addressLine1)}|${input.city}|${input.state}|${input.zip}|${axis}`;
  let hash = 0;
  for (const char of seed) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }

  const base = axis === "lat" ? 41.4993 : -81.6944;
  const offset = ((hash % 2000) - 1000) / 100000;
  return Number((base + offset).toFixed(7));
}

function toRadians(value: number) {
  return (value * Math.PI) / 180;
}
