export interface PropertyProvider {
  enrichByAddress(input: { addressLine1: string; city: string; state: string; zip: string }): Promise<Record<string, unknown>>;
}
