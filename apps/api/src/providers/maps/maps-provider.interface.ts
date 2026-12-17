export type AddressInput = {
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  zip: string;
  latitude?: number | null;
  longitude?: number | null;
};

export type AddressSuggestion = {
  label: string;
  placeId?: string;
  addressLine1?: string;
  city?: string;
  state?: string;
  zip?: string;
};

export type NormalizedAddress = {
  addressLine1: string;
  displayAddressLine1: string;
  city: string;
  state: string;
  zip: string;
  formattedAddress: string;
  latitude?: number;
  longitude?: number;
  placeId?: string;
  provider: "fake" | "google";
  raw?: Record<string, unknown>;
};

export type Coordinates = {
  latitude: number;
  longitude: number;
};

export interface MapsProvider {
  autocomplete(input: {
    query: string;
    sessionToken?: string;
    country?: string;
    limit?: number;
  }): Promise<AddressSuggestion[]>;

  normalizeAddress(input: AddressInput): Promise<NormalizedAddress>;

  geocode(input: AddressInput): Promise<NormalizedAddress>;

  distanceMiles(from: Coordinates, to: Coordinates): number;
}
