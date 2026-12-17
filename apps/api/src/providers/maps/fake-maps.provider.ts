import { BadRequestException, Injectable } from "@nestjs/common";
import { haversineDistanceMiles, normalizeAddressLocally } from "./address-utils";
import { AddressInput, AddressSuggestion, Coordinates, MapsProvider } from "./maps-provider.interface";

@Injectable()
export class FakeMapsProvider implements MapsProvider {
  async autocomplete(input: { query: string; limit?: number }): Promise<AddressSuggestion[]> {
    const query = input.query.trim();
    if (query.length < 2) return [];

    const limit = Math.max(1, Math.min(input.limit ?? 5, 10));
    const base = {
      label: `${query}, Cleveland, OH`,
      city: "Cleveland",
      state: "OH",
      zip: "44105"
    };

    return Array.from({ length: limit }, (_, index) => ({
      ...base,
      label: index === 0 ? base.label : `${query} Apt ${index + 1}, Cleveland, OH`,
      addressLine1: index === 0 ? query : `${query} Apt ${index + 1}`,
      placeId: `fake-place-${Buffer.from(`${query}-${index}`).toString("base64url")}`
    }));
  }

  async normalizeAddress(input: AddressInput) {
    return this.geocode(input);
  }

  async geocode(input: AddressInput) {
    if (!input.addressLine1?.trim() || !input.city?.trim() || !input.state?.trim() || !input.zip?.trim()) {
      throw new BadRequestException("Address, city, state, and zip are required.");
    }
    return normalizeAddressLocally(input);
  }

  distanceMiles(from: Coordinates, to: Coordinates) {
    return haversineDistanceMiles(from, to);
  }
}
