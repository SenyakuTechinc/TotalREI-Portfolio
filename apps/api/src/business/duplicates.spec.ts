import { describe, expect, it } from "vitest";
import { ContactType } from "@prisma/client";
import { normalizeAddressKey, normalizeContactValue, normalizeOwnerKey } from "./duplicates";

describe("duplicate normalization", () => {
  it("normalizes phones and emails", () => {
    expect(normalizeContactValue(ContactType.PHONE, "(214) 555-0110")).toBe("+12145550110");
    expect(normalizeContactValue(ContactType.EMAIL, "Maria.Santos@Example.COM")).toBe("maria.santos@example.com");
  });

  it("normalizes property and owner matching keys", () => {
    expect(normalizeAddressKey({ addressLine1: " 1842   Cedar Bend Dr ", zip: "75218" })).toBe(
      "1842 cedar bend dr|75218"
    );
    expect(
      normalizeOwnerKey({
        fullName: " Maria   Santos ",
        mailingAddress: "1842 Cedar Bend Dr",
        mailingZip: "75218"
      })
    ).toBe("maria santos|1842 cedar bend dr|75218");
  });
});
