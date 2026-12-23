import { afterEach, describe, expect, it, vi } from "vitest";
import { Command } from "commander";
import { capture } from "./agent-help.test-helper.js";
import { printAgentHelp, type AgentHelpSelector } from "./agent-help.js";
import { buildDynamicCommands } from "./dynamic-commands.js";
import { extractOperations } from "../parser/extractor.js";
import type { RuntimeConfig } from "../executor/types.js";
import type { OpenAPISpec } from "../parser/types.js";

afterEach(() => vi.restoreAllMocks());

const get = (tag: string, summary: string, operationId?: string) => ({
  get: { tags: [tag], summary, ...(operationId ? { operationId } : {}) },
});

/** Upper-case and multi-word tags, plus operations whose names collide. */
const spec: OpenAPISpec = {
  openapi: "3.0.0",
  info: { title: "Names", version: "1" },
  paths: {
    "/fipe/marcas/v1/{tipo}": get("FIPE", "Brands by type"),
    "/fipe/preco/v1/{codigo}": get("FIPE", "Price by code"),
    "/a/{id}": get("Feriados Nacionais", "First", "readThing"),
    "/b/{id}": get("Feriados Nacionais", "Second", "readThing"),
  },
};
const groups = extractOperations(spec);

/** Every `group command` pair the CLI would accept. */
function runnable(): string[] {
  const prog = new Command();
  buildDynamicCommands(prog, groups, {} as RuntimeConfig, spec);
  return prog.commands.flatMap((g) => g.commands.map((c) => `${g.name()} ${c.name()}`)).sort();
}

const help = (selector: AgentHelpSelector) =>
  capture(() => printAgentHelp(groups, spec, selector)).doc;

describe("agent help names match the command tree", () => {
  it("in the full catalog", () => {
    const { commands } = help({ all: true });
    const listed = Object.entries(commands).flatMap(([g, cmds]) =>
      Object.keys(cmds as object).map((c) => `${g} ${c}`)
    );
    expect(listed.sort()).toEqual(runnable());
  });

  it("when drilling down from the root", () => {
    const listed = Object.keys(help({ progressive: true }).groups).flatMap((group) =>
      Object.keys(help({ group }).commands).map((c) => `${group} ${c}`)
    );
    expect(listed.sort()).toEqual(runnable());
  });

  it("in search results", () => {
    expect(Object.keys(help({ find: "/" }).matches).sort()).toEqual(runnable());
  });

  it("in the example, for each colliding command", () => {
    for (const pair of runnable()) {
      const [group, command] = pair.split(" ");
      const doc = help({ group, command });
      expect(doc.command).toBe(command);
      expect(doc.example).toContain(`spec2cli ${pair}`);
    }
  });

  it("still finds a group by the spec's own tag", () => {
    expect(help({ group: "Feriados Nacionais" }).group).toBe("feriados-nacionais");
  });
});
