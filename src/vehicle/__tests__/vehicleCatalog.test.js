import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { getVehicleCatalogItem } from "../../vehicleCatalog.js";
import { MULTI_VEHICLE_DEMO_QUOTES_BY_FLOW } from "../multiVehicleDemoData.js";

describe("vehicleCatalog", () => {
  it("finds a catalog item by its exact displayed label", () => {
    const result = getVehicleCatalogItem("car", "Toyota Avanza 1.5 G");

    assert.equal(result?.label, "Toyota Avanza 1.5 G");
    assert.equal(result?.ojkCategory, "Angkutan Penumpang");
  });

  it("resolves every multi vehicle simulation item to a catalog category", () => {
    Object.entries(MULTI_VEHICLE_DEMO_QUOTES_BY_FLOW).forEach(([flowType, quotes]) => {
      const catalogType = flowType === "motor" ? "motor" : "car";

      quotes.forEach((quote) => {
        const result = getVehicleCatalogItem(catalogType, quote.vehicleName);

        assert.ok(result?.ojkCategory, `${flowType} simulation vehicle is missing a catalog match: ${quote.vehicleName}`);
      });
    });
  });
});
