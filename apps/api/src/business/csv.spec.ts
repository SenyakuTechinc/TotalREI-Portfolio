import { describe, expect, it } from "vitest";
import { parseCsv } from "./csv";

describe("parseCsv", () => {
  it("parses quoted commas and maps rows by header", () => {
    const parsed = parseCsv('ownerName,address,city,state,zip\n"Maria Santos","1842 Cedar Bend Dr, Unit A",Dallas,TX,75218');

    expect(parsed.headers).toEqual(["ownerName", "address", "city", "state", "zip"]);
    expect(parsed.rows[0]).toMatchObject({
      ownerName: "Maria Santos",
      address: "1842 Cedar Bend Dr, Unit A",
      city: "Dallas"
    });
  });
});
