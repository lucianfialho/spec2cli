import { describe, it, expect } from "vitest";
import { buildUrl } from "./request.js";
import type { Operation } from "../parser/types.js";

const op: Operation = {
  id: "getItem",
  method: "GET",
  path: "/items/{id}",
  summary: "",
  description: "",
  params: [{ name: "id", in: "path", type: "string", required: true, description: "" }],
  bodyRequired: false,
  security: [],
};
const url = (id: string) => buildUrl(op, { id }, "https://example.com/api");

describe("path parameters", () => {
  it("stay inside their segment", () => {
    expect(url("../../admin?x=1#y")).toBe("https://example.com/api/items/..%2F..%2Fadmin%3Fx=1%23y");
  });

  it("keep characters that are legal in a segment", () => {
    expect(url("a@b:c,d+e")).toBe("https://example.com/api/items/a@b:c,d+e");
  });

  it.each(["", ".", ".."])("reject %j", (id) => {
    expect(() => url(id)).toThrow("Invalid value for --id");
  });
});
