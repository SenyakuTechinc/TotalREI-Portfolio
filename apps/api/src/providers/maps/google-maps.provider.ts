import { BadRequestException, Injectable, ServiceUnavailableException } from "@nestjs/common";
import { haversineDistanceMiles, normalizeAddressLocally } from "./address-utils";
import {
  AddressInput,
  AddressSuggestion,
  Coordinates,
  MapsProvider,
  NormalizedAddress
} from "./maps-provider.interface";

type GoogleAutocompleteResponse = {
  status: string;
  predictions?: Array<{
    description: string;
    place_id: string;
    structured_formatting?: { main_text?: string; secondary_text?: string };
  }>;
  error_message?: string;
};

type GoogleGeocodeResponse = {
  status: string;
  results?: Array<{
    formatted_address: string;
    place_id: string;
    geometry?: { location?: { lat: number; lng: number } };
    address_components?: Array<{
      long_name: string;
      short_name: string;
      types: string[];
    }>;
  }>;
  error_message?: string;
};

@Injectable()
export class GoogleMapsProvider implements MapsProvider {
  constructor(private readonly apiKey: string) {}

  async autocomplete(input: {
    query: string;
    sessionToken?: string;
    country?: string;
    limit?: number;
  }): Promise<AddressSuggestion[]> {
    if (!input.query.trim()) return [];

    const url = new URL("https://maps.googleapis.com/maps/api/place/autocomplete/json");
    url.searchParams.set("input", input.query.trim());
    url.searchParams.set("key", this.apiKey);
    url.searchParams.set("types", "address");
    url.searchParams.set("components", `country:${input.country ?? "us"}`);
    if (input.sessionToken) url.searchParams.set("sessiontoken", input.sessionToken);

    const body = await this.fetchGoogle<GoogleAutocompleteResponse>(url);
    if (body.status !== "OK" && body.status !== "ZERO_RESULTS") {
      throw new ServiceUnavailableException(body.error_message ?? `Google Places returned ${body.status}.`);
    }

    return (body.predictions ?? []).slice(0, input.limit ?? 5).map((prediction) => ({
      label: prediction.description,
      placeId: prediction.place_id,
      addressLine1: prediction.structured_formatting?.main_text
    }));
  }

  async normalizeAddress(input: AddressInput) {
    return this.geocode(input);
  }

  async geocode(input: AddressInput): Promise<NormalizedAddress> {
    const local = normalizeAddressLocally(input);
    const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
    url.searchParams.set("address", `${input.addressLine1}, ${input.city}, ${input.state} ${input.zip}`);
    url.searchParams.set("key", this.apiKey);

    const body = await this.fetchGoogle<GoogleGeocodeResponse>(url);
    if (body.status === "ZERO_RESULTS") {
      throw new BadRequestException("Google Maps could not geocode that address.");
    }
    if (body.status !== "OK") {
      throw new ServiceUnavailableException(body.error_message ?? `Google Geocoding returned ${body.status}.`);
    }

    const result = body.results?.[0];
    const location = result?.geometry?.location;
    if (!result || !location) {
      throw new BadRequestException("Google Maps did not return a geocoded location.");
    }

    const components = result.address_components ?? [];
    const streetNumber = this.component(components, "street_number");
    const route = this.component(components, "route");
    const city = this.component(components, "locality") ?? this.component(components, "postal_town") ?? local.city;
    const state = this.component(components, "administrative_area_level_1", "short_name") ?? local.state;
    const zip = this.component(components, "postal_code") ?? local.zip;
    const line = [streetNumber, route].filter(Boolean).join(" ") || input.addressLine1;
    const normalized = normalizeAddressLocally({
      ...input,
      addressLine1: line,
      city,
      state,
      zip,
      latitude: location.lat,
      longitude: location.lng
    });

    return {
      ...normalized,
      formattedAddress: result.formatted_address,
      placeId: result.place_id,
      latitude: location.lat,
      longitude: location.lng,
      provider: "google",
      raw: { status: body.status }
    };
  }

  distanceMiles(from: Coordinates, to: Coordinates) {
    return haversineDistanceMiles(from, to);
  }

  private async fetchGoogle<T>(url: URL): Promise<T> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new ServiceUnavailableException(`Google Maps request failed with ${response.status}.`);
    }
    return (await response.json()) as T;
  }

  private component(
    components: NonNullable<GoogleGeocodeResponse["results"]>[number]["address_components"],
    type: string,
    field: "long_name" | "short_name" = "long_name"
  ) {
    return components?.find((component) => component.types.includes(type))?.[field];
  }
}
