import { describe, expect, it } from "vitest";
import { haversineDistanceMiles, normalizeAddressLocally } from "./address-utils";

describe("maps address utilities", () => {
  it("normalizes common street suffixes for duplicate detection", () => {
    const normalized = normalizeAddressLocally({
      addressLine1: "900 Normalized Avenue.",
      city: "cleveland",
      state: "oh",
      zip: "44105-1234"
    });

    expect(normalized.addressLine1).toBe("900 NORMALIZED AVE");
    expect(normalized.city).toBe("Cleveland");
    expect(normalized.state).toBe("OH");
    expect(normalized.zip).toBe("44105");
    expect(normalized.latitude).toBeTypeOf("number");
    expect(normalized.longitude).toBeTypeOf("number");
  });

  it("calculates distance in miles", () => {
    const distance = haversineDistanceMiles(
      { latitude: 41.4993, longitude: -81.6944 },
      { latitude: 41.5033, longitude: -81.6894 }
    );

    expect(distance).toBeGreaterThan(0);
    expect(distance).toBeLessThan(1);
  });
});
