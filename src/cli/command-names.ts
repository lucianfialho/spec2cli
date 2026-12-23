import { simplifyName } from "./spec-hints.js";
import { sanitizeCommandName, uniqueName } from "./sanitize.js";
import type { Operation, OperationGroup } from "../parser/types.js";

export { simplifyName };

/**
 * Names every command in a group, guaranteeing they are distinct.
 *
 * simplifyName strips the tag from the operationId, which readily collapses two
 * operations onto one name — `searchItems` and `searchItem` under the `items`
 * tag both become `search`. Commander rejects the duplicate by throwing while
 * the command tree is being built, which kills the process before any command
 * runs: a single colliding pair makes the whole CLI unusable for that spec,
 * `--help` included.
 *
 * Colliding names are disambiguated by HTTP method first, since that is what
 * usually distinguishes them and it reads well. A numeric suffix covers
 * whatever still overlaps after that.
 */
export function commandNamesForGroup(group: OperationGroup): string[] {
  const baseNames = group.operations.map((op) => simplifyName(op.id, group.tag));

  const baseCounts = new Map<string, number>();
  for (const name of baseNames) {
    baseCounts.set(name, (baseCounts.get(name) ?? 0) + 1);
  }

  const used = new Map<string, number>();
  return group.operations.map((op, index) => {
    const baseName = baseNames[index];
    const collides = (baseCounts.get(baseName) ?? 0) > 1;
    const preferred = collides ? `${baseName}-${op.method.toLowerCase()}` : baseName;

    const seen = used.get(preferred) ?? 0;
    used.set(preferred, seen + 1);
    return seen === 0 ? preferred : `${preferred}-${seen + 1}`;
  });
}

export interface NamedOperation {
  name: string;
  op: Operation;
}

export interface NamedGroup {
  name: string;
  group: OperationGroup;
  operations: NamedOperation[];
}

/**
 * The names a caller can actually type, for every group and command.
 *
 * Both the command tree and agent help read from here. When each derived its own
 * names, help advertised groups the CLI rejected and listed only one of several
 * colliding commands, which left an agent unable to reach the others.
 */
export function nameGroups(groups: OperationGroup[]): NamedGroup[] {
  const used = new Set<string>();
  return groups.map((group) => {
    const names = commandNamesForGroup(group);
    return {
      name: uniqueName(sanitizeCommandName(group.tag), used),
      group,
      operations: group.operations.map((op, index) => ({ name: names[index], op })),
    };
  });
}
