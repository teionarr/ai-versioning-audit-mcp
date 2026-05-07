import { DISCIPLINE_TEXT } from "./content.js";

type Domain = {
  id: string;     // slug, e.g. "prompt-versioning"
  title: string;  // original heading text
  body: string;
};

const domains = parseDomains(DISCIPLINE_TEXT);

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/^the-/, "");
}

function parseDomains(md: string): Domain[] {
  const out: Domain[] = [];
  const lines = md.split("\n");

  type Open = { id: string; title: string; start: number };
  let open: Open | null = null;

  const flush = (endLineExclusive: number) => {
    if (!open) return;
    const body = lines.slice(open.start, endLineExclusive).join("\n").trimEnd();
    out.push({ id: open.id, title: open.title, body });
    open = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    const m = /^## (.+)$/.exec(line);
    if (m) {
      flush(i);
      const title = m[1]!.trim();
      open = { id: slugify(title), title, start: i };
    }
  }
  flush(lines.length);
  return out;
}

export function listDomains(): { id: string; title: string }[] {
  return domains.map(({ id, title }) => ({ id, title }));
}

export function getDomain(id: string): string | null {
  const trimmed = id.trim().toLowerCase();
  const hit = domains.find((d) => d.id === trimmed);
  return hit ? hit.body : null;
}

export function knownDomainIds(): string[] {
  return domains.map((d) => d.id);
}
