import { describe, expect, it } from "vitest";
import { resolveOperationId } from "./naming.js";

describe("resolveOperationId without an operationId", () => {
  it("names a versioned route after its resource, not its version", () => {
    expect(resolveOperationId(undefined, "get", "/fipe/marcas/v1")).toBe("listMarcas");
    expect(resolveOperationId(undefined, "get", "/fipe/preco/v1/{codigo}")).toBe("getPreco");
  });

  it("ignores a leading version", () => {
    expect(resolveOperationId(undefined, "get", "/v2/pets")).toBe("listPets");
  });

  it("falls back to the version when the path has nothing else", () => {
    expect(resolveOperationId(undefined, "get", "/v1")).toBe("listV1");
  });
});
