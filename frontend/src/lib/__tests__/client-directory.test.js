import { selectWonClients } from "../client-directory";

describe("selectWonClients", () => {
  const records = [
    { id: "won-1", name: "Studio Alpha", email: "alpha@example.test", service: "Branding", lead_status: "won" },
    { id: "won-2", name: "Beta", email: "beta@example.test", service: "Web Design", lead_status: "won" },
    { id: "open-1", name: "Gamma", email: "gamma@example.test", service: "Motion", lead_status: "proposal" },
    { id: "legacy-1", name: "Legacy", email: "legacy@example.test", service: "Photo", lead_status: undefined },
  ];

  test("returns only won leads", () => {
    expect(selectWonClients(records).map((item) => item.id)).toEqual(["won-1", "won-2"]);
  });

  test("filters won leads by name, email and service without case sensitivity", () => {
    expect(selectWonClients(records, "ALPHA").map((item) => item.id)).toEqual(["won-1"]);
    expect(selectWonClients(records, "BETA@EXAMPLE").map((item) => item.id)).toEqual(["won-2"]);
    expect(selectWonClients(records, "web design").map((item) => item.id)).toEqual(["won-2"]);
  });

  test("handles invalid input safely", () => {
    expect(selectWonClients(null)).toEqual([]);
    expect(selectWonClients(records, "   ")).toHaveLength(2);
  });
});
