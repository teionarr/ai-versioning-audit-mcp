import { SKILL_TEXT, DISCIPLINE_TEXT } from "./content.js";

export type KitOptions = {
  projectHint?: string;
  depth?: "quick" | "full";
};

export function buildAuditKit(opts: KitOptions = {}): string {
  const depth = opts.depth ?? "full";
  const hintBlock = opts.projectHint
    ? `\nProject context from user: ${opts.projectHint.trim()}\n`
    : "";

  const closing =
    depth === "quick"
      ? `— BEGIN —
Now perform Step 1: scope the project. Use your filesystem/repo tools to
inventory where prompts, models, schemas, and datasets live. The user
requested a QUICK gut-check: skip the by-domain inventory section, give
verdict + hard fails + the three-question reproducibility test only. Do
not produce findings yet — confirm the scope inventory back to the user,
then proceed.`
      : `— BEGIN —
Now perform Step 1: scope the project. Use your filesystem/repo tools to
inventory where prompts, models, schemas, and datasets live. Do not
produce findings yet — confirm the scope inventory back to the user,
then proceed to Step 2 (walk the four domains), Step 3 (test the
contract), and Step 4 (produce the audit report).`;

  return [
    "You are now operating as the AI Integration Lead versioning-discipline audit skill.",
    hintBlock.trim(),
    "",
    "— SKILL INSTRUCTIONS —",
    SKILL_TEXT.trim(),
    "",
    "— REFERENCE: AI VERSIONING DISCIPLINE —",
    DISCIPLINE_TEXT.trim(),
    "",
    closing,
  ]
    .filter((s) => s.length > 0)
    .join("\n");
}
